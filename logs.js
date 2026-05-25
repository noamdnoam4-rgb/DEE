const { Client, ApplicationCommandType, ApplicationCommandOptionType, InteractionContextType, PermissionsBitField, MessageFlags, ChannelType } = require('discord.js');
module.exports = {
    name: 'logs',
    description: "Gérer les logs du robot",
    category: "Configuration",
    ownerOnly: false,
    cooldown: 3000,
    disable: false,
    type: ApplicationCommandType.ChatInput,
    default_member_permissions: [PermissionsBitField.Flags.Administrator],
    default_permission: false,
    contexts: [InteractionContextType.Guild],
    options: [
        {
            name: 'list',
            description: 'Voir la liste des type de logs ainsi que les salons configurer',
            type: ApplicationCommandOptionType.Subcommand,
        },
        {
            name: 'delete',
            description: 'Supprimer un type de logs',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                {
                    name: "nom",
                    description: "Quel type de logs voulez-vous supprimer ?",
                    type: ApplicationCommandOptionType.String,
                    required: true,
                    autocomplete: true,
                },
            ],
        },
        {
            name: 'configure',
            description: 'Configurer un type de logs.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                {
                    name: "nom",
                    description: "Quel type de logs configurer ?",
                    type: ApplicationCommandOptionType.String,
                    required: true,
                    autocomplete: true,
                },
                {
                    name: "salon",
                    description: "Quel salon voulez-vous configurer ?",
                    type: ApplicationCommandOptionType.Channel,
                    required: true,
                },
            ],
        },
    ],

    autocomplete: async (client, interaction) => {
        if (!interaction.isAutocomplete()) return;

        const subcommand = interaction.options.getSubcommand();
        const focusedOption = interaction.options.getFocused(true);

        const data = client.db('guild', interaction.guildId);
        let choices = [];

        if (subcommand === 'delete') {

            choices = Object.keys(data.ChannelLogs)
                .filter((key) => key.toLowerCase().startsWith(focusedOption.value.toLowerCase()))
                .map((key) => ({ name: key, value: key }));

        } else if (subcommand === 'configure') {

            choices = Object.keys(data.ChannelLogs)
                .filter((key) => key.toLowerCase().startsWith(focusedOption.value.toLowerCase()))
                .map((key) => ({ name: key, value: key }));

        }

        await interaction.respond(choices)
    },
    /**
     * @param {Client} client
     * @param {ChatInputCommandInteraction} interaction
     */
    run: async (client, interaction) => {
        const subcommand = interaction.options.getSubcommand();
        const guildData = client.db('guild', interaction.guildId);
        
        if (subcommand === 'list') {
            let logs = '';
            for (const [key, value] of Object.entries(guildData.ChannelLogs)) {
                if (value) {
                    logs += `・ \`\`${key}\`\` : <#${value}>\n`;
                } else {
                    logs += `・ \`\`${key}\`\` : *Pas configuré*\n`;
                }
            }

            return interaction.reply({ content: `${client.config.emoji.yes} *Listes des types de logs : *\n${logs}` });

        } else if (subcommand === 'delete') {

            const nameLogs = interaction.options.getString('nom');

            if (!Object.keys(guildData.ChannelLogs).includes(nameLogs)) {
                return interaction.reply({ content: `${client.config.emoji.no} *Le type de logs \`\`${nameLogs}\`\` n'existe pas !*`, flags: MessageFlags.Ephemeral });
            }

            delete guildData.ChannelLogs[nameLogs];
            client.save('guild', interaction.guildId);
            return interaction.reply({ content: `${client.config.emoji.yes} *Le type de logs \`\`${nameLogs}\`\` a bien été supprimé !*` });
        } else if (subcommand === 'configure') {

            const nameLogs = interaction.options.getString('nom');
            const channel = interaction.options.getChannel('salon');

            if (!Object.keys(guildData.ChannelLogs).includes(nameLogs)) {
                return interaction.reply({ content: `${client.config.emoji.no} *Le type de logs \`\`${nameLogs}\`\` n'existe pas !*`, flags: MessageFlags.Ephemeral });
            }

            if (!channel) {
                return interaction.reply({ content: `${client.config.emoji.no} *Vous devez fournir un salon !*`, flags: MessageFlags.Ephemeral });
            }

            if (channel.type !== ChannelType.GuildText) {
                return interaction.reply({ content: `${client.config.emoji.no} *Vous devez fournir un salon texte !*`, flags: MessageFlags.Ephemeral });
            }

            guildData.ChannelLogs[nameLogs] = channel.id;
            client.save('guild', interaction.guildId);
            return interaction.reply({ content: `${client.config.emoji.yes} *Le type de logs \`\`${nameLogs}\`\` a bien été configuré !*` });
        }
    }
};