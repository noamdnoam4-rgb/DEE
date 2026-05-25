const {
    ApplicationCommandType,
    ApplicationCommandOptionType,
    InteractionContextType,
    PermissionsBitField,
    PermissionFlagsBits,
    ChannelType,
    MessageFlags
} = require('discord.js');

module.exports = {
    name: 'addping',
    description: "Envoie un @everyone dans un salon défini.",
    category: "Developper",
    ownerOnly: false,
    disable: false,
    cooldown: 3000,
    type: ApplicationCommandType.ChatInput,
    default_member_permissions: [PermissionsBitField.Flags.Administrator],
    default_bot_permissions: [PermissionsBitField.Flags.SendMessages],
    contexts: [InteractionContextType.Guild],
    options: [
        {
            name: 'salon',
            description: 'Salon où envoyer le ping (@everyone)',
            type: ApplicationCommandOptionType.Channel,
            required: true,
            channel_types: [ChannelType.GuildText]
        }
    ],
    run: async (client, interaction) => {
        const channel = interaction.options.getChannel('salon');

        if (!channel.permissionsFor(interaction.guild.members.me).has([
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.MentionEveryone
        ])) {
            return interaction.reply({
                content: "*Je n'ai pas la permission d'envoyer des messages ou de mentionner @everyone dans ce salon. Veuillez vérifier mes permissions et réessayer.*",
                flags: MessageFlags.Ephemeral
            });
        }

        try {
            await channel.send({ content: '@everyone' });
            await interaction.reply({
                content: `*Le ping \`@everyone\` a été envoyé dans <#${channel.id}> avec succès !*`,
                allowedMentions: { parse: [] }
            });

        } catch (err) {
            await interaction.reply({
                content: "*Une erreur est survenue lors de l'envoi du message. Veuillez réessayer plus tard !*",
                flags: MessageFlags.Ephemeral
            });
        }
    }
};