const { Client, ApplicationCommandType, ChatInputCommandInteraction, EmbedBuilder, version, InteractionContextType } = require("discord.js");
const package = require("../../../package.json");
module.exports = {
    name: "binfo",
    description: "Envoie les information du robot.",
    category: "Information",
    ownerOnly: false,
    cooldown: 3000,
    disable: false,
    type: ApplicationCommandType.ChatInput,
    default_member_permissions: null,
    default_permission: false,
    contexts: [InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel],
    /**
     * @param {Client} client
     * @param {ChatInputCommandInteraction} interaction
    */
    run: async (client, interaction) => {

        const creator = await client.users.fetch("1219664341658370059")

        const embed = new EmbedBuilder()
            .setColor(client.color)
            .setAuthor({ name: `Information concernant ${client.user.username}` })
            .addFields(
                {
                    name: `${client.emoji.bot} Profil du robot`,
                    value: `> ・ **Nom:** \`\`${client.user.username}\`\`\n> ・ **ID:** \`\`${client.user.id}\`\`\n > ・ **Date de création:** <t:1742668170> (<t:1742668170:R>)`,
                    inline: false,
                },
                {
                    name: `${client.emoji.dev} Créateur`,
                    value: `> ・ **Nom:** \`\`${creator.username}\`\`\n> ・ **ID:** \`\`${creator.id}\`\``,
                    inline: false,
                },
                {
                    name: `${client.emoji.infos} Statistiques du serveur`,
                    value: `> ・ **Membres:** \`\`${client.guilds.cache.reduce((acc, guild) => acc + guild.memberCount, 0).toLocaleString("fr-FR")}\`\``,
                    inline: false,
                },
                {
                    name: `${client.emoji.slash} Information du BOT`,
                    value: `> ・ **Hébergeur:** \`\`Elypse Cloud\`\`\n> ・ **Version:** \`\`${package.version}\`\`\n> ・ **Langage:** \`\`JavaScript\`\`\n> ・ **Discord.js:** \`\`${version}\`\`\n> ・ **Node.js:** \`\`${process.version}\`\`\n> ・ **Démarré:** <t:${(client.readyTimestamp / 1000).toFixed()}:R>`,
                    inline: false,
                },
            )

            .setThumbnail(client.user.displayAvatarURL({ size: 4096 }))
            .setFooter({
                text: interaction.user.tag,
                iconURL: interaction.user.displayAvatarURL({ size: 4096 })
            })
            .setTimestamp();

        interaction.reply({ embeds: [embed], components: [client.addButton.elypsecloud] });
    }
}