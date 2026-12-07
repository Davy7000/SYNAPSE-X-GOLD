const { Module } = require("../main");
const fs = require("fs");
const os = require("os");
const path = require("path");
const axios = require("axios");
const ffmpeg = require("fluent-ffmpeg");
const { findMusic } = require("./utils");
const { searchYoutube } = require("./utils/yt");

// Extrait un court passage audio (marche aussi avec une vidéo)
const extrait = (entree, sortie, debut) =>
    new Promise((resolve, reject) => {
        ffmpeg(entree)
            .seekInput(debut)
            .duration(20)
            .noVideo()
            .audioChannels(1)
            .audioFrequency(44100)
            .format("mp3")
            .on("end", resolve)
            .on("error", reject)
            .save(sortie);
    });

const nombre = (n) =>
    Number.isFinite(Number(n)) && n !== null && n !== ""
        ? Number(n).toLocaleString("fr-FR")
        : "Inconnu";

const duree = (ms) => {
    if (!ms) return "Inconnue";
    const s = Math.round(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const noms = (liste) => liste?.map((e) => e.name).join(", ") || "Inconnu";

// Vues et likes (service gratuit Return YouTube Dislike)
async function statsYoutube(id) {
    try {
        const { data } = await axios.get(
            "https://returnyoutubedislikeapi.com/votes",
            { params: { videoId: id }, timeout: 15000 }
        );
        return { vues: data.viewCount, likes: data.likes };
    } catch {
        return {};
    }
}

Module(
    {
        pattern: "identify ?(.*)",
        desc: "Identifie la chanson d'un audio ou d'une vidéo",
        use: "search"
    },
    async (message) => {
        const reply = message.reply_message;
        if (!reply || !(reply.audio || reply.video || reply.document)) {
            return await message.sendReply("_Répondez à un audio ou une vidéo avec la commande identify._");
        }

        let fichier;
        const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "identify-"));

        try {
            await message.sendReply("_🎧 Recherche de la chanson..._");
            fichier = await reply.download();

            // 1. Reconnaissance : début, puis 30 s plus loin si rien trouvé
            let song;
            for (const debut of [0, 30]) {
                const sortie = path.join(dossier, `${debut}.mp3`);
                await extrait(fichier, sortie, debut);
                if (fs.statSync(sortie).size < 10000) break;
                song = await findMusic(fs.readFileSync(sortie));
                if (song) break;
            }
            if (!song) return await message.sendReply("❌ _Chanson non reconnue._");

            const artistes = noms(song.artists);

            // 2. Vidéo YouTube correspondante
            let id = song.external_metadata?.youtube?.vid;
            let video;
            try {
                const resultats = await searchYoutube(`${artistes} ${song.title}`, 5);
                video = resultats.find((v) => v.id === id) || (!id && resultats[0]);
                id = id || video?.id;
            } catch (e) {
                console.error("identify: recherche YouTube impossible:", e.message);
            }
            const stats = id ? await statsYoutube(id) : {};

            // 3. Résultat
            const texte = [
                "*🎵 Chanson identifiée*",
                "",
                `*Titre :* ${song.title}`,
                `*Artiste :* ${artistes}`,
                `*Album :* ${song.album?.name || "Inconnu"}`,
                `*Sortie :* ${song.release_date || "Inconnue"}`,
                `*Durée :* ${duree(song.duration_ms)}`,
                `*Genres :* ${noms(song.genres)}`,
                `*Label :* ${song.label || "Inconnu"}`,
                ...(id
                    ? [
                          "",
                          `*👁️ Vues :* ${nombre(stats.vues ?? video?.views)}`,
                          `*👍 Likes :* ${nombre(stats.likes)}`,
                          ...(video?.channel?.name ? [`*📺 Chaîne :* ${video.channel.name}`] : []),
                          `*🔗* https://youtu.be/${id}`
                      ]
                    : [])
            ].join("\n");

            if (id) {
                try {
                    return await message.sendMessage(
                        { url: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` },
                        "image",
                        { caption: texte }
                    );
                } catch (e) {
                    console.error("identify: image impossible:", e.message);
                }
            }
            await message.sendReply(texte);
        } catch (error) {
            console.error("identify:", error);
            await message.sendReply("❌ _Impossible d'identifier ce fichier._");
        } finally {
            fs.rmSync(dossier, { recursive: true, force: true });
            if (fichier) fs.rmSync(fichier, { force: true });
        }
    }
);
