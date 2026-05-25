const { Client, ApplicationCommandType, ApplicationCommandOptionType, EmbedBuilder , MessageFlags, ButtonStyle, ActionRowBuilder, InteractionContextType } = require('discord.js');

module.exports = {
    name: 'achat',
    description: "Gérer les achats sur le serveur",
    category: "Developper",
    ownerOnly: true,
    cooldown: 3000,
    disable: false,
    type: ApplicationCommandType.ChatInput,
    default_member_permissions: null,
    default_permission: false,
    contexts: [InteractionContextType.Guild],
    options: [
        {
            name: 'add',
            description: 'Ajouter un type de logs à configurer',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                {
                    name: "nom",
                    description: "Quel type de logs voulez-vous ajouter ?",
                    type: ApplicationCommandOptionType.String,
                    required: true,
                },
                {
                    name: "paypal",
                    description: "Quel paypal voulez-vous ajouter ? (Uniquement le pseudo du paypal)",
                    type: ApplicationCommandOptionType.String,
                    required: true,
                },
                {
                    name: "prix",
                    description: "Quel prix voulez-vous ajouter ?",
                    type: ApplicationCommandOptionType.Number,
                    required: true,
                },
            ],
        },
        {
            name: 'list',
            description: 'Voir la liste des type de logs ainsi que les salons configurer',
            type: ApplicationCommandOptionType.Subcommand,
        },
        {
            name: "delete",
            description: "Supprimer un type de logs",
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
            name: "edit",
            description: "Editer un type de logs",
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                {
                    name: "nom",
                    description: "Quel type de logs voulez-vous editer ?",
                    type: ApplicationCommandOptionType.String,
                    required: true,
                    autocomplete: true,
                },
                {
                    name: "prix",
                    description: "Quel prix voulez-vous editer ?",
                    type: ApplicationCommandOptionType.Number,
                    required: true,
                },
            ],
        }
    ],
    /**
     * @param {Client} client
     * @param {ChatInputCommandInteraction} interaction
     */
    autocomplete: async (client, interaction) => {
        if (!interaction.isAutocomplete()) return;

        const focusedOption = interaction.options.getFocused(true);

        const data = client.db('guild', interaction.guild.id);
        const choices = Object.keys(data.Achats)
            .filter((key) => key.toLowerCase().startsWith(focusedOption.value.toLowerCase()))
            .map((key) => ({ name: key, value: key }));

        await interaction.respond(choices);
    },
    run: async (client, interaction) => { 
        

        // client.db.reloadData('guild', `${interaction.guild.id}.json`);
        const data = client.db('guild', interaction.guild.id);

        if (!Object.values(client.db('owners', 'owners.json')).includes(interaction.user.id)) {
            return interaction.reply({ content: `${client.config.emoji.no} Vous n'avez pas les permissions nécessaires pour exécuter cette commande.`, MessageFlags: MessageFlags.Ephemeral });
        }

        const command = interaction.options.getSubcommand();

        if (command === 'add') {

            const nomAchat = interaction.options.getString('nom');
            const price = interaction.options.getNumber('prix').toFixed(2);
            const paypal = interaction.options.getString('paypal');

            if (Object.keys(data.Achats).includes(nomAchat)) {
                return interaction.reply({ content: `${client.config.emoji.no} Le type d'achat \`\`${nomAchat}\`\` existe deja !`, ephemeral: MessageFlags.Ephemeral });
            }

            data.Achats[nomAchat] = {
                price: price,
                paypal: paypal
            }

            client.save('guild', interaction.guild.id);
            return interaction.reply({ content: `${client.config.emoji.yes} Le type d'achat \`\`${nomAchat} pour ${price}€\`\` a bien été ajouté !` });
        
        } else if (command === 'list') {

            let achat = '';
            for (const [key, value] of Object.entries(data.Achats)) {
                achat += `> ・ \`\`${key}\`\` : ${value.price ? value.price + '  €' : 'Non configuré'} | Paypal : ${value.paypal ? value.paypal : 'Non configuré'}\n`;
            }

            const embed = new EmbedBuilder()
                .setAuthor({ name: `Liste des types d'achat`, iconURL: client.config.footer.icon_url })
                .setColor(client.color)
                .setDescription(`${achat}`)
                .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                .setTimestamp();

            interaction.reply({ embeds: [embed] });

        } else if (command === 'delete') {

            const nomAchat = interaction.options.getString('nom');

            if (!Object.keys(data.Achats).includes(nomAchat)) {
                return interaction.reply({ content: `${client.config.emoji.no} Le type d'achat \`\`${nomAchat}\`\` n'existe pas !`, ephemeral: MessageFlags.Ephemeral });
            }

            delete data.Achats[nomAchat];
            client.save('guild', interaction.guild.id);
            return interaction.reply({ content: `${client.config.emoji.yes} Le type d'achat \`\`${nomAchat}\`\` a bien été supprimé !` });
        } else if (command === 'edit') {

            const nomAchat = interaction.options.getString('nom');
            const pricea = interaction.options.getNumber('prix');
            const price = pricea.toFixed(2);

            if (!Object.keys(data.Achats).includes(nomAchat)) {
                return interaction.reply({ content: `${client.config.emoji.no} Le type d'achat \`\`${nomAchat}\`\` n'existe pas !`, ephemeral: MessageFlags.Ephemeral });
            }

            if (Object.values(data.Achats).includes(price)) {
                return interaction.reply({ content: `${client.config.emoji.no} Le prix pour \`\`${nomAchat}\`\` est déjà sur \`\`${price}€\`\` !`, ephemeral: MessageFlags.Ephemeral });
            }

            data.Achats[nomAchat] = {
                price: price,
                paypal: data.Achats[nomAchat].paypal
            }

            client.save('guild', interaction.guild.id);
            return interaction.reply({ content: `${client.config.emoji.yes} Le prix pour \`\`${nomAchat}\`\` a bien été modifié par \`\`${price}€\`\` !` });
        }
    }
}