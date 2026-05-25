const {
  ApplicationCommandType,
  ApplicationCommandOptionType,
  InteractionContextType,
  EmbedBuilder,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  MessageFlags,
} = require('discord.js');

module.exports = {
  name: 'paypal',
  description: "Affiche le PayPal",
  category: "Developper",
  ownerOnly: false,
  disable: false,
  cooldown: 3000,
  type: ApplicationCommandType.ChatInput,
  default_member_permissions: false,
  default_bot_permissions: false,
  contexts: [InteractionContextType.Guild],
  options: [
    {
      name: 'montant',
      description: 'Quel montant ?',
      type: ApplicationCommandOptionType.Number,
      required: true
    }
  ],
  run: async (client, interaction) => {

    const data = client.db('ticket', interaction.guild?.id);

    const roleStaff = data.RoleStaff;
    if (!roleStaff || Object.keys(roleStaff).length === 0) {
      return interaction.reply({ content: `${client.config.emoji.no} Aucun rôle staff n'a été défini pour ce serveur.`, flags: MessageFlags.Ephemeral });
    }

    if (!Object.values(roleStaff).some(roleId => interaction.member.roles.cache.has(roleId))) {
      return interaction.reply({ content: `${client.config.emoji.no} Vous n'avez pas les permissions nécessaires pour exécuter cette commande.`, flags: MessageFlags.Ephemeral });
    }

    const montant = interaction.options.getNumber("montant").toFixed(2);

    const embedPaypal = new EmbedBuilder()
      .setAuthor({ 
        name: "Paiement par PayPal", 
        iconURL: client.config.footer.icon_url 
      })
      .setTitle(`Facture de ${montant}€`)
      .setDescription(
        `Merci de procéder au paiement via PayPal en suivant les instructions ci-dessous.\n\n` +
        `***Lien de paiement direct :***\n` +
        `[Cliquez ici pour payer ${montant}€](https://paypal.me/antoniorabate/${montant})\n\n` +
        `⚠️ **Instructions importantes :**`
      )
      .addFields(
        {
          name: "📧 Mode de paiement",
          value: "**Proche** (sans message)",
          inline: true
        },
        {
          name: "🚨 Attention",
          value: "Ne pas utiliser \"**Biens et Services**\"",
          inline: true
        },
        {
          name: "Étapes à suivre",
          value: 
            "1️⃣ Cliquez sur le bouton PayPal ci-dessous\n" +
            "2️⃣ Effectuez le paiement en mode **Proche**\n" +
            "3️⃣ Envoyez un screenshot de confirmation\n" +
            "4️⃣ Attendez la validation de votre commande",
          inline: false
        },
        {
          name: "Exemple de capture d'écran du paiement",
          value: "Votre screenshot doit ressembler à [cet exemple](https://image.noelshack.com/fichiers/2024/46/7/1731874838-exemple-paypal-sana.png)",
          inline: false
        }
      )
      .setColor(client.color || '#953dc1')
      .setThumbnail('https://cdn.discordapp.com/attachments/1234567890/paypal-logo.png')
      .setImage('https://image.noelshack.com/fichiers/2024/46/7/1731874838-exemple-paypal-sana.png')
      .setFooter({ 
        text: `Demandé par ${interaction.user.displayName} • S4NA DEV`, 
        iconURL: interaction.user.displayAvatarURL({ dynamic: true }) 
      })
      .setTimestamp();

    const buttonPaypal = new ButtonBuilder()
      .setLabel('💳 Payer avec PayPal')
      .setStyle(ButtonStyle.Link)
      .setURL(`https://paypal.me/antoniorabate/${montant}`);

    const buttonExample = new ButtonBuilder()
      .setLabel('📸 Voir l\'exemple')
      .setStyle(ButtonStyle.Link)
      .setURL('https://image.noelshack.com/fichiers/2024/46/7/1731874838-exemple-paypal-sana.png');

    const row = new ActionRowBuilder()
      .addComponents(buttonPaypal, buttonExample);

    await interaction.reply({
      embeds: [embedPaypal],
      components: [row]
    });

  }
};
