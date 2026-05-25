const {
    ApplicationCommandType,
    ApplicationCommandOptionType,
    InteractionContextType,
    MediaGalleryBuilder,
    MediaGalleryItemBuilder,
    ButtonBuilder,
    ButtonStyle,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorSpacingSize,
    MessageFlags,
} = require('discord.js');


module.exports = {
    name: 'buy',
    description: "Vendre un service à un client",
    category: "Developper",
    ownerOnly: false,
    cooldown: 3000,
    disable: false,
    type: ApplicationCommandType.ChatInput,
    default_member_permissions: null,
    default_permission: false,
    contexts: [InteractionContextType.Guild],
    options: [
        {
            name: "achat",
            description: "Quel script souhaite-il acheter ?",
            type: ApplicationCommandOptionType.String,
            required: true,
            autocomplete: true
        }
    ],

    autocomplete: async (client, interaction) => {
        if (!interaction.isAutocomplete()) return;

        const focusedOption = interaction.options.getFocused(true);

        const data = client.db('guild', interaction.guild.id);
        const choices = Object.keys(data.Achats)
            .filter((key) => key.toLowerCase().startsWith(focusedOption.value.toLowerCase()))
            .map((key) => ({ name: key, value: key }));

        await interaction.respond(choices);
    },
    /**
     * @param {Client} client
     * @param {ChatInputCommandInteraction} interaction
     */
    run: async (client, interaction) => {

        const dataTicket = client.db('ticket', interaction.guild.id);
        const dataGuild = client.db('guild', interaction.guild.id);

        const adminRoleIDs = Object.values(dataTicket.RoleStaff || {});
        if (!interaction.member.roles.cache.some(role => adminRoleIDs.includes(role.id))) {
            return interaction.reply({ content: `${client.config.emoji.no} Vous n'avais pas la permission d'executer cette commande !` });
        }

        const script = interaction.options.getString("achat");
        if (!script) return interaction.reply({ content: `${client.config.emoji.no} Vous devez choisir un script !`, ephemeral: MessageFlags.Ephemeral });

        if (!Object.keys(dataGuild.Achats).includes(script)) return interaction.reply({ content: `${client.config.emoji.no} Ce script n'existe pas !`, ephemeral: MessageFlags.Ephemeral });

        if (dataGuild.Achats[script] === null || dataGuild.Achats[script] === undefined || dataGuild.Achats[script] === 'null' || dataGuild.Achats[script] === 'undefined' || dataGuild.Achats[script] === "") return interaction.reply({ content: `${client.config.emoji.no} Le script \`\`${script}\`\` n'a pas de prix fixe !`, ephemeral: MessageFlags.Ephemeral });




        const container = new ContainerBuilder();

        const text1 = new TextDisplayBuilder().setContent(
            [
                `## **S4NA DEV**`,
                `**PayPal**`,
                `- **Montant** : ${dataGuild.Achats[script].price}€`,
                `- **Mode de paiement** : Proche (**sans message**, pour éviter tout problème)**`,
                `- ⚠️ Si vous effectuez le paiement en "Biens et Services", vous ne recevrez pas ce qui vous est dû.`,
                `- **Lien PayPal** :`,
                `  - https://paypal.me/${dataGuild.Achats[script].paypal}/${dataGuild.Achats[script].price}`,
                `- Une fois la transaction effectuée, merci d’envoyer un **screenshot** en pièce jointe.`,
                `- Votre capture devrait ressembler à cet exemple :`,
            ].join('\n')
        );

        container.addTextDisplayComponents(text1);

        container.addSeparatorComponents(separator =>
            separator.setSpacing(SeparatorSpacingSize.Large)
        );

        const headerImage = new MediaGalleryBuilder().addItems([new MediaGalleryItemBuilder().setURL('https://image.noelshack.com/fichiers/2024/46/7/1731874838-exemple-paypal-sana.png'),]);
        container.addMediaGalleryComponents(headerImage);

        container.addSeparatorComponents(separator =>
            separator.setSpacing(SeparatorSpacingSize.Large)
        );

        container.setAccentColor(client.colorhex)

        const buttonPaypal = new ButtonBuilder()
            .setEmoji(client.emoji.flash)
            .setLabel('Paypal')
            .setStyle(ButtonStyle.Link)
            .setURL(`https://paypal.me/${dataGuild.Achats[script].paypal}/${dataGuild.Achats[script].price}`);

        container.addActionRowComponents(row => row.addComponents(buttonPaypal));

        await interaction.reply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
        });
    },
};
