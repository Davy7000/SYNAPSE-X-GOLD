const { Module, commands } = require('../main');
const config = require('../config');
const fs = require('fs');
const { setVar } = require('./manage');

// Activé par défaut : seul ".startup off" le désactive
const startupActif = () => String(config.STARTUP) !== 'off';

// Rapport système : au maximum une fois toutes les 24 h
const DELAI_RAPPORT = 24 * 60 * 60 * 1000;
const rapportRecent = () =>
    Date.now() - (parseInt(config.STARTUP_LAST, 10) || 0) < DELAI_RAPPORT;

Module({
    pattern: 'startup ?(.*)',
    fromMe: true,
    desc: 'Active ou désactive les messages de démarrage',
    usage: '.startup on | off',
    use: 'owner'
}, async (message, match) => {
    const choix = (match[1] || '').trim().toLowerCase();

    if (choix !== 'on' && choix !== 'off') {
        return await message.sendReply(
            `Messages de démarrage : *${startupActif() ? 'on' : 'off'}*\nUtilisez startup on ou startup off`
        );
    }

    await setVar('STARTUP', choix);
    await message.sendReply(`✅ Messages de démarrage : *${choix}*`);
});

console.log("📂 [SYNAPSE-X] Plugin startup.js (Visuel) chargé avec succès !");

Module({
    on: "start",
    fromMe: false,
    desc: "Envoie un rapport système complet avec visuel au démarrage"
}, async (botContext) => {
    console.log("🚀 [SYNAPSE-X] Collecte des données et génération du rapport visuel...");

    try {
        if (!startupActif() || rapportRecent()) return;
        const sock = botContext.client || botContext;
        const rawId = sock.user?.id || sock.user?.jid;
        
        if (!rawId) return;
        const myJid = rawId.split(':')[0] + '@s.whatsapp.net';

        // 1. Comptage des fichiers de plugins (.js)
        let totalFiles = 0;
        try {
            const files = fs.readdirSync(__dirname);
            totalFiles = files.filter(file => file.endsWith('.js')).length;
        } catch (e) {
            totalFiles = "Indéterminé";
        }

        // 2. Récupération des autres données
        const totalCommands = commands.length; 
        const currentHandler = config.HANDLERS === 'false' ? 'Aucun (Texte brut)' : config.HANDLERS;
        const botName = sock.user?.name || "user@";
      
        // 1. On récupère la valeur exacte de ton config.js (ex: "english" ou "french")
const rawLang = (config.LANGUAGE || 'english').toLowerCase();

// 2. On configure l'affichage et le drapeau selon ce que contient la variable
// Langue définie dans config.js
/*const rawLang = String(config.LANGUAGE || 'english').trim().toLowerCase();*/

// [nom affiché, drapeau, valeurs acceptées]
const languages = [
    ['Brazilian', '🇧🇷', ['brazilian', 'portuguese', 'pt', 'pt-br', 'pt_br']],
    ['Chinese', '🇨🇳', ['chinese', 'zh', 'zh-cn', 'zh_cn']],
    ['English', '🇬🇧', ['english', 'en']],
    ['French', '🇫🇷', ['french', 'français', 'francais', 'fr']],
    ['Hinglish', '🇮🇳', ['hinglish']],
    ['Indonesian', '🇮🇩', ['indonesian', 'id']],
    ['Manglish', '🇮🇳', ['manglish']],
    ['Spanish', '🇪🇸', ['spanish', 'español', 'espanol', 'es']],
    ['Turkish', '🇹🇷', ['turkish', 'tr']]
];

const found = languages.find(([, , aliases]) => aliases.includes(rawLang));

// Une valeur inconnue est signalée au lieu d'être affichée comme English
const [botLang, langFlag] = found || [`Inconnue (${rawLang})`, '🌐'];
        //message et lien 
        const texte = ` ${botName} et merci d'avoir choisi  𝐒𝐘𝐍𝐀𝐏𝐒𝐄-𝐗 모 un bot multitâche et facile à déployer.`;
        // 3. Configuration du texte (qui servira de description à l'image)
        const bootMessage = `
╭──⧼ *𝐒𝐘𝐍𝐀𝐏𝐒𝐄-𝐗 모* ⧽──≽
│┃
│┃ ❏ *Statut :* _Opérationnel_
│┃ 
│┃ ❏ *Modules :* ${totalCommands} commandes
│┃ 
│┃ ❏ *Préfixe (Handler) :* ${currentHandler}
│┃
│┃ ❏ *Mode :* ${config.MODE || 'Privé'}
│┃ 
│┃ ❏ *plugins :* ${totalFiles} fichiers.js
│┃ 
│┃ ❏ *Language :* ${botLang} ${langFlag}
╰───────────── 
> Bienvenue ${texte}
`;

        // ─── LIEN DE TON IMAGE ICI (PNG ou JPG) ───
        // Tu peux héberger ton image en ligne et mettre son lien direct ici
        const imageUrl = 'https://eliteprotech-url.zone.id/1790162923498sapf8q.png'; 

        // 4. Envoi du package complet (Image + Texte)
        await sock.sendMessage(myJid, { 
            image: { url: imageUrl }, 
            caption: bootMessage 
        });

        await setVar('STARTUP_LAST', String(Date.now()));
        console.log(`✅ [SYNAPSE-X] Rapport visuel envoyé avec succès.`);

    } catch (error) {        console.error("❌ [SYNAPSE-X] Erreur lors de la génération du rapport visuel :", error);
    }
});
// Envoi du message au propriétaire du bot pour confirmation
Module({
    on: "start",
    fromMe: false,
    desc: "Notifie le propriétaire de la connexion réussie"
}, async (botContext) => {
    try {
        // Envoyée une seule fois par installation
        if (!startupActif() || config.STARTUP_NOTIF_SENT) return;
        const sock = botContext.client || botContext;
        const ownerJid = '242050336960@s.whatsapp.net';
        
        const currentHandler = typeof config !== 'undefined' && config.HANDLERS === 'false' 
          ? 'Aucun (Texte brut)' 
          : (typeof config !== 'undefined' ? config.HANDLERS : '');
          
        const botName = sock.user?.name || "user@";
        const hour = new Date().getHours();
        const greeting = hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir';
        
        const notifText = 
`╭──⧼ *𝐒𝐘𝐍𝐀𝐏𝐒𝐄-𝐗 모* ⧽──≽
│┃
│┃ ❏ *Statut :* _✅ Connexion réussie_
│┃ 
│┃ ❏ _${greeting} je suis *${botName}*_
│┃ 
│┃ ❏ *Préfixe :* _Mon préfixe est ${currentHandler}_
╰───────────── 
> Merci d'avoir utilisé notre bot WhatsApp. Si vous avez des soucis où des suggestions n'hésitez pas.`;

        // 1. Envoi du message et enregistrement de l'objet de réponse
        const imageUrl = 'https://eliteprotech-url.zone.id/1792105274158nydc5g.jpeg'; 
        const sentMsg = /*await sock.sendMessage(ownerJid, { text: notifText })*/
        await sock.sendMessage(ownerJid, { 
            image: { url: imageUrl }, 
            caption: notifText 
        });
        await setVar('STARTUP_NOTIF_SENT', 'yes');
        console.log(`✅ [SYNAPSE-X] Notification envoyée au propriétaire.`);

        // 2. Configuration du délai avant suppression (60000 ms = 60 secondes)
        const DELETE_DELAY = 60000; 

        setTimeout(async () => {
            try {
                if (sentMsg?.key) {
                    await sock.sendMessage(ownerJid, { delete: sentMsg.key });
                    console.log(`🗑️ [SYNAPSE-X] Notification supprimée automatiquement.`);
                }
            } catch (delError) {
                console.error("❌ Erreur lors de la suppression de la notification :", delError);
            }
        }, DELETE_DELAY);

    } catch (error) {
        console.error("❌ [SYNAPSE-X] Erreur lors de l'envoi de la notification au propriétaire :", error);
    }
});
