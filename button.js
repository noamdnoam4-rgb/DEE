const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');

module.exports = async (button) => {

  button.create_ticket = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('ticket-category-select')
      .setPlaceholder('Sélectionnez un type de ticket')
      .addOptions([
        {
          label: 'Achat / SAV',
          description: 'Pour vos achats et le service après-vente / For purchases and after-sales service',
          value: 'achat',
          emoji: '💰'
        },
        {
          label: 'Visibilité',
          description: 'Pour les demandes de visibilité / For visibility requests',
          value: 'partenaire',
          emoji: '🤝'
        },
        {
          label: 'Clown',
          description: 'Pour les demandes spéciales / For special requests',
          value: 'clown',
          emoji: '🤡'
        },
        {
          label: 'VIP',
          description: 'Achat VIP / VIP Purchase',
          value: 'vip',
          emoji: '⭐'
        }
      ])
  )

  button.manage_ticket = new ActionRowBuilder().addComponents(
    [
      { customId: 'info-ticket', emoji: "ℹ️", label: "Informations du ticket", style: ButtonStyle.Primary },
      { customId: 'delete-ticket', emoji: "❌", label: "Supprimer le ticket", style: ButtonStyle.Danger },

      // { customId: 'claim-ticket', emoji: "🔒", label: "Claim", style: ButtonStyle.Success },
    ].map(options => new ButtonBuilder(options))
  );
}