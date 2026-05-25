const { EmbedBuilder, Events, TextChannel } = require('discord.js');
const moment = require("moment");
moment.locale("fr");

module.exports = {
    name: Events.GuildBanAdd,
    once: false,
    start: true,
    async execute(client, ban) {
        const data = client.db('guild', ban.guild?.id);

        try {
            const auditLogs = await ban.guild.fetchAuditLogs({ type: 22, limit: 1 });
            const banLog = auditLogs.entries.first();

            if (!banLog) return console.log(`🔴 Aucun log d'audit trouvé pour le ban de ${ban.user.tag}.`);

            const mod = banLog.executor;
            const reason = banLog.reason || "Aucune raison fournie";


            if (!data.ChannelLogs || !data.ChannelLogs['Bans']) {
                console.log(`🔴 Aucun canal de logs configuré pour les bans.`);
                return;
            }
            
            const channel = ban.guild.channels.cache.get(data.ChannelLogs['Bans']);
            if (!channel || !(channel instanceof TextChannel)) {
                console.log(`🔴 Le canal avec l'ID ${data.ChannelLogs['Bans']} n'existe pas ou n'est pas un salon texte.`);
                return;
            }

            const LogsBan = new EmbedBuilder()
            .setAuthor({ name: "Logs Bans", url: client.config.support })
            .setColor(client.color)
            .setThumbnail(ban.user.displayAvatarURL({ dynamic: true, size: 4096, format: "png" }))
            .setDescription("Un membre a été banni !")
            .addFields({
                name: "> Membre",
                value: `${ban.user} ` + "`" + `| ${ban.user.username} | ${ban.user.id}` + "`",
                inline: false
            },
            {
                name: "> Modérateur",
                value: `${mod} ` + "`" + `| ${mod.tag} | ${mod.id}` + "`",
                inline: false
            },
            {
                name: "> Banni le",
                value: `<t:${Math.floor(Date.now() / 1000)}> (<t:${Math.floor(Date.now() / 1000)}:R>)`,
                inline: false
            },
            {
                name: "> Raison du bannissement",
                value: ` \`\` ${reason} \`\` `,
                inline: false
            })
            .setFooter({ iconURL: client.config.footer.logo, text: client.config.footer.server })
            await channel.send({ embeds: [LogsBan] });

            const userSanctions = data.Sanctions?.Mod?.[ban.user.id] || [];
            const alreadyBanned = userSanctions.some(s => s.type === "Bannissement");

            if (alreadyBanned) {
                console.log(`⚠️ ${ban.user.tag} a déjà une sanction de type Bannissement. Aucune nouvelle sanction ajoutée.`);
                return;
            }

            const formattedDate = new Date().toLocaleString('fr-FR', {
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
                hour: '2-digit', minute: '2-digit', second: '2-digit'
            });

            const randomString = (length) => 
                Math.random().toString(36).slice(2, 2 + length).toUpperCase();

            const sanction = {
                userId: ban.user.id,
                username: ban.user.globalName || ban.user.username,
                moderatorId: mod.id,
                staffname: mod.globalName || mod.username,
                type: "Bannissement",
                code: randomString(4),
                reason,
                date: formattedDate,
                timestamps: Math.floor(Date.now() / 1000),
            };
            
            if (!data.Sanctions.BansCount) data.Sanctions = { BansCount: {} };
            if (!data.Sanctions.Mod) data.Sanctions = { Mod: {} };
            if (!data.Sanctions.Mod[ban.user.id]) data.Sanctions.Mod[ban.user.id] = [];
            data.Sanctions.Mod[ban.user.id].push(sanction);
            data.Sanctions.BansCount[mod.id] = (data.Sanctions.BansCount[mod.id] || 0) + 1;
            client.save('guild', ban.guild.id);
            console.log(`✅ ${ban.user.tag} a été enregistré dans les sanctions.`);
        } catch (error) {
            console.error('❌ Erreur lors de la récupération des logs d’audit :', error);
        }
    }
};
