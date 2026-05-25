const { Client, ApplicationCommandType, ChatInputCommandInteraction, EmbedBuilder, InteractionContextType, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
module.exports = {
    name: "uinfo",
    description: "Envoie les information d'un utilisateur.",
    category: "Information",
    ownerOnly: false,
    cooldown: 3000,
    disable: false,
    type: ApplicationCommandType.ChatInput,
    default_member_permissions: null,
    default_permission: false,
    contexts: [InteractionContextType.Guild],
    options: [
        {
            name: "user",
            description: "Quel utilisateur ?",
            type: 6,
            required: true
        }
    ],
    /**
     * @param {Client} client
     * @param {ChatInputCommandInteraction} interaction
    */
    run: async (client, interaction) => {

        const user = interaction.options.getUser("user") || interaction.user

        if (!interaction.guild) {

            const embed = new EmbedBuilder()
                .setAuthor({ name: `Quel informations souhaite tu savoir ?`, iconURL: client.config.footer.icon_url })
                .setColor(client.color)
                .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 4096, format: "png" }))
                .addFields(
                    {
                        name: "**Informations de l'utilisateur global :**",
                        value: `**Robot :** ${user.bot ? client.config.emoji.yes : client.config.emoji.no}\n**User :** ${user}\n**User Tag :** \`\`${user.tag}\`\`\n**User ID :** \`\`${user.id}\`\`\n**Compte crée le :** <t:${Date.parse(user.createdAt) / 1000}> (<t:${Date.parse(user.createdAt) / 1000}:R>)\n`,
                        inline: false
                    })
                .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                .setTimestamp()

            interaction.reply({ embeds: [embed] })
        } else {

            const member = interaction.guild.members.cache.get(user.id)
            const embed = new EmbedBuilder()
                .setAuthor({ name: `Quel informations souhaite tu savoir ?`, iconURL: client.config.footer.icon_url })
                .setColor(client.color)
                .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 4096, format: "png" }))
                .addFields(
                    {
                        name: "**Informations de l'utilisateur global :**",
                        value: `**Robot :** ${user.bot ? client.config.emoji.yes : client.config.emoji.no}\n**User :** ${user}\n**User Tag :** \`\`${user.tag}\`\`\n**User ID :** \`\`${user.id}\`\`\n**Compte crée le :** <t:${Date.parse(user.createdAt) / 1000}> (<t:${Date.parse(user.createdAt) / 1000}:R>)\n`,
                        inline: false
                    },
                    {
                        name: "**Informations de l'utilisateur sur le serveur :**",
                        value: `**A rejoins le serveur le :** <t:${Date.parse(member.joinedAt) / 1000}> (<t:${Date.parse(member.joinedAt) / 1000}:R>)\n**Pseudo :** ${member.nickname === null ? `\`\`${user.globalName || user.username}\`\`` : `\`\`${member.nickname}\`\``}\n**Dernier boost :** ${member.premiumSince ? `<t:${Date.parse(member.premiumSince) / 1000}> (<t:${Date.parse(member.premiumSince) / 1000}:R>)` : "Aucun boost."}\n**Rôle le plus élevé :** ${member.roles.highest}\n`
                    }
                )
                .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                .setTimestamp()

            interaction.reply({ embeds: [embed] })

        }
    },
}