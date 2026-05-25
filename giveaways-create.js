const { Client, ApplicationCommandType, ApplicationCommandOptionType, EmbedBuilder, PermissionsBitField, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js');

module.exports = {
    name: 'giveaway-create',
    description: "Créer un giveaway.",
    category: "Giveaways",
    ownerOnly: false,
    cooldown: 3000,
    disable: false,
    type: ApplicationCommandType.ChatInput,
    default_member_permissions: [PermissionsBitField.Flags.ManageGuild],
    default_permissions: [
        PermissionsBitField.Flags.ManageGuild,
        PermissionsBitField.Flags.EmbedLinks,
        PermissionsBitField.Flags.SendMessages
    ],
    options: [
        {
            name: "durée",
            description: "Durée du giveaway (ex: 1h, 30m, 1d)",
            type: ApplicationCommandOptionType.String,
            required: true
        },
        {
            name: "prix",
            description: "Le prix à gagner",
            type: ApplicationCommandOptionType.String,
            required: true
        },
        {
            name: "gagnants",
            description: "Nombre de gagnants",
            type: ApplicationCommandOptionType.Integer,
            required: true,
            min_value: 1,
            max_value: 20
        },
        {
            name: "salon",
            description: "Salon où publier le giveaway",
            type: ApplicationCommandOptionType.Channel,
            required: false
        },
        {
            name: "description",
            description: "Description du giveaway",
            type: ApplicationCommandOptionType.String,
            required: false
        }
    ],

    run: async (client, interaction) => {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        const duration = interaction.options.getString("durée");
        const prize = interaction.options.getString("prix");
        const winners = interaction.options.getInteger("gagnants");
        const channel = interaction.options.getChannel("salon") || interaction.channel;
        const description = interaction.options.getString("description") || "Participez en cliquant sur 🎉 !";
        const giveawayData = client.db('giveaway', interaction.guildId) || {};
        // Convertir la durée en millisecondes
        const timeRegex = /^(\d+)([smhd])$/;
        const match = duration.match(timeRegex);

        if (!match) {
            return interaction.editReply({
                content: "❌ Format de durée invalide. Utilisez: s (secondes), m (minutes), h (heures), d (jours). Exemple: 1h, 30m, 1d"
            });
        }

        const [, amount, unit] = match;
        const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
        const ms = parseInt(amount) * multipliers[unit];

        if (ms < 10000) {
            return interaction.editReply({
                content: "❌ La durée minimale est de 10 secondes."
            });
        }

        if (ms > 7 * 24 * 60 * 60 * 1000) {
            return interaction.editReply({
                content: "❌ La durée maximale est de 7 jours."
            });
        }

        giveawayData.ID++
        client.save('giveaway', interaction.guildId);

        const endTime = Date.now() + ms;
        const giveawayId = `giveaway_${giveawayData.ID}`;

        const embed = new EmbedBuilder()
            .setTitle("🎉 GIVEAWAY 🎉")
            .setDescription(`**Prix:** ${prize}\n\n${description}\n\n**Gagnants:** ${winners}\n**Participants:** 0\n**Se termine:** <t:${Math.floor(endTime / 1000)}:R>\n**Organisé par:** ${interaction.user}`)
            .setColor(client.color)
            .setFooter({ text: `ID: ${giveawayId}` })
            .setTimestamp();

        const button = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`giveaway_join_${giveawayData.ID}`)
                    .setLabel("🎉 Participer")
                    .setStyle(ButtonStyle.Primary)
            );

        try {
            const message = await channel.send({ embeds: [embed], components: [button] });

            // Ajouter le nouveau giveaway
            giveawayData[giveawayId] = {
                id: giveawayId,
                messageId: message.id,
                channelId: channel.id,
                guildId: interaction.guildId,
                prize: prize,
                winners: winners,
                endTime: endTime,
                participants: [],
                ended: false,
                createdBy: interaction.user.id
            };

            // Sauvegarder dans la base de données
            client.save('giveaway', interaction.guildId);

            // Programmer la fin du giveaway
            setTimeout(() => {
                endGiveaway(client, giveawayId, interaction.guildId);
            }, ms);

            interaction.editReply({
                content: `✅ Giveaway créé avec succès dans ${channel} !`
            });

        } catch (error) {
            console.error('Erreur lors de la création du giveaway:', error);
            interaction.editReply({
                content: "❌ Une erreur est survenue lors de la création du giveaway."
            });
        }
    }
};


async function endGiveaway(client, giveawayId, guildId) {
    const giveawayData = client.db('giveaway', guildId);

    if (!giveawayData || !giveawayData[giveawayId]) return;

    const giveaway = giveawayData[giveawayId];

    if (giveaway.ended) return;

    try {
        const guild = client.guilds.cache.get(giveaway.guildId);
        const channel = guild.channels.cache.get(giveaway.channelId);
        const message = await channel.messages.fetch(giveaway.messageId);

        if (giveaway.participants.length === 0) {
            const embed = new EmbedBuilder()
                .setTitle("🎉 GIVEAWAY TERMINÉ 🎉")
                .setDescription(`**Prix:** ${giveaway.prize}\n\n❌ Aucun participant ! Le giveaway est annulé.`)
                .setColor("#FF0000")
                .setTimestamp();

            await message.edit({ embeds: [embed], components: [] });
            delete giveawayData[giveawayId];
            client.save('giveaway', guildId);
        } else {
            const shuffled = [...giveaway.participants].sort(() => 0.5 - Math.random());
            const winners = shuffled.slice(0, Math.min(giveaway.winners, giveaway.participants.length));

            const embed = new EmbedBuilder()
                .setTitle("🎉 GIVEAWAY TERMINÉ 🎉")
                .setDescription(`**Prix:** ${giveaway.prize}\n\n**Gagnant(s):** ${winners.map(id => `<@${id}>`).join(', ')}\n\n**Participants:** ${giveaway.participants.length}`)
                .setColor("#00FF00")
                .setTimestamp();

            await message.edit({ embeds: [embed], components: [] });
            await channel.send(`🎉 Félicitations ${winners.map(id => `<@${id}>`).join(', ')} ! Vous avez gagné **${giveaway.prize}** !`);
        }

        giveaway.ended = true;
        client.save('giveaway', guildId);

    } catch (error) {
        console.error('Erreur lors de la fin du giveaway:', error);
    }
}