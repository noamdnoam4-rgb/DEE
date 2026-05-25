const { Client, ApplicationCommandType, ChatInputCommandInteraction, InteractionContextType, EmbedBuilder } = require("discord.js");

module.exports = {
    name: "sinfo",
    description: "Envoie les information du serveur.",
    category: "Information",
    ownerOnly: false,
    cooldown: 3000,
    disable: false,
    type: ApplicationCommandType.ChatInput,
    default_member_permissions: null,
    default_permission: false,
    contexts: [InteractionContextType.Guild],
    /**
     * @param {Client} client
     * @param {ChatInputCommandInteraction} interaction
    */
    run: async (client, interaction) => {

        if (interaction.guild) {

            const boostlvl = {
                0: "Aucun level.",
                1: "Level 1.",
                2: "Level 2.",
                3: "Level 3."
            };
            /////////////////////
            const rolesMap = interaction.guild.roles.cache.map((role) => role.toString());
            const emotesMap = interaction.guild.emojis.cache.map((emoji) => emoji.toString());
            /////////////////////
            const annonces = interaction.guild.channels.cache.filter(
                (channel) => channel.type === 5
            ).size
            const categories = interaction.guild.channels.cache.filter(
                (channel) => channel.type === 4
            ).size
            const texts = interaction.guild.channels.cache.filter(
                (channel) => channel.type === 0
            ).size
            const voices = interaction.guild.channels.cache.filter(
                (channel) => channel.type === 2
            ).size
            /////////////////////

            let own = await interaction.guild.fetchOwner()

            const embed = new EmbedBuilder()
                .setAuthor({ name: "Quel informations souhaite tu savoir ?", iconURL: client.config.footer.icon_url })
                .setColor(client.color)
                .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 4096, format: "png" }))
                .addFields(
                    {
                        name: "**Informations principal du serveur :**",
                        value: `**Nom :** \`\`${interaction.guild.name}\`\`\n**ID :** \`\`${interaction.guild.id}\`\`\n**Serveur crée le :** <t:${Date.parse(interaction.guild.createdAt) / 1000}> (<t:${Date.parse(interaction.guild.createdAt) / 1000}:R>)\n**Nombres de membres :** \`\`${interaction.guild.memberCount}\`\`\n**Nombres d'humains :** \`\`${interaction.guild.members.cache.filter((member) => !member.user.bot).size}\`\`\n**Nombres de bots :** \`\`${interaction.guild.members.cache.filter((member) => member.user.bot).size}\`\`\n**Partenaire :** ${interaction.guild.partnered ? client.config.emoji.yes : client.config.emoji.no}\n`,
                        inline: false
                    },
                    {
                        name: "Information détaillés du serveur",
                        value: `**Nombre de boosts :** \`\`${interaction.guild.premiumSubscriptionCount
                            }\`\` | **Level:**  \`\`${boostlvl[interaction.guild.premiumTier]}\`\`\n**Nombres de rôles :** \`\`${rolesMap.length}\`\`\n**Nombres d'émojis :** \`\`${emotesMap.length}\`\`\n**Nombres de catégories :** \`\`${categories}\`\`\n**Salons d'annonces :** \`\`${annonces}\`\`\n**Salons vocaux :** \`\`${voices}\`\`\n**Salons textuels :** \`\`${texts}\`\``
                    },
                    {
                        name: "Informations sur le créateur :",
                        value: `**Utilisateur :** <@${interaction.guild.ownerId}>\n**Nom global :** \`\`${interaction.guild.members.cache.get(own.id) ? interaction.guild.members.cache.get(own.id).user.globalName : "Utilisateur Inconnu"}\`\`\n**Identifiant :** \`\`${interaction.guild.ownerId}\`\``
                    })
                .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                .setTimestamp()

            interaction.reply({ embeds: [embed] })
        }
    }
}