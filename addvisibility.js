const {
  ApplicationCommandType,
  ApplicationCommandOptionType,
  InteractionContextType,
  PermissionsBitField,
  PermissionFlagsBits,
  EmbedBuilder,
  ChannelType,
  MessageFlags
} = require('discord.js');

module.exports = {
  name: 'addvisibility',
  description: "Ajoute un salon visibilité.",
  category: "Developper",
  ownerOnly: false,
  disable: false,
  cooldown: 3000,
  type: ApplicationCommandType.ChatInput,
  default_member_permissions: [PermissionsBitField.Flags.Administrator],
  default_bot_permissions: [PermissionsBitField.Flags.ManageChannels],
  contexts: [InteractionContextType.Guild],
  options: [
    {
      name: 'salon',
      description: 'Nom du salon ?',
      type: ApplicationCommandOptionType.String,
      required: true
    },
    {
      name: 'utilisateur',
      description: 'Utilisateur ?',
      type: ApplicationCommandOptionType.User,
      required: true
    }
  ],
  run: async (client, interaction) => {
    try {
      const salon = interaction.options.getString('salon');
      const user = interaction.options.getUser('utilisateur');

      // Defer the reply to prevent timeout
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      if (user && user.bot) {
        return interaction.editReply({ content: 'Vous ne pouvez pas ajouter un bot !' });
      }

      const category = interaction.guild.channels.cache.get(client.config.config.CategorieVisibility);
      
      if (!category) {
        return interaction.editReply({ content: 'Erreur : Catégorie de visibilité introuvable. Vérifiez la configuration.' });
      }

      const memberRole = interaction.guild.roles.cache.get(client.config.config.RoleMember);
       
       if (!memberRole) {
         return interaction.editReply({ content: 'Erreur : Rôle Member introuvable. Vérifiez la configuration.' });
       }

       const permissionOverwrites = [
         {
           id: interaction.guild.roles.everyone.id,
           deny: [
             PermissionFlagsBits.ViewChannel,
             PermissionFlagsBits.SendMessages,
             PermissionFlagsBits.AddReactions,
             PermissionFlagsBits.CreatePublicThreads,
             PermissionFlagsBits.CreatePrivateThreads,
             PermissionFlagsBits.SendMessagesInThreads
           ]
         },
         {
           id: memberRole.id,
           allow: [
             PermissionFlagsBits.ViewChannel,
             PermissionFlagsBits.ReadMessageHistory
           ],
           deny: [
             PermissionFlagsBits.SendMessages,
             PermissionFlagsBits.AddReactions,
             PermissionFlagsBits.AttachFiles,
             PermissionFlagsBits.CreatePublicThreads,
             PermissionFlagsBits.CreatePrivateThreads,
             PermissionFlagsBits.SendMessagesInThreads
           ]
         },
         {
           id: client.user.id,
           allow: [
             PermissionFlagsBits.SendMessages,
             PermissionFlagsBits.ViewChannel,
             PermissionFlagsBits.AttachFiles,
             PermissionFlagsBits.EmbedLinks,
             PermissionFlagsBits.ReadMessageHistory,
             PermissionFlagsBits.ManageMessages
           ]
         },
         {
           id: user.id,
           allow: [
             PermissionFlagsBits.SendMessages,
             PermissionFlagsBits.ViewChannel,
             PermissionFlagsBits.AttachFiles,
             PermissionFlagsBits.ReadMessageHistory
           ],
           deny: [
             PermissionFlagsBits.AddReactions,
             PermissionFlagsBits.CreatePublicThreads,
             PermissionFlagsBits.CreatePrivateThreads,
             PermissionFlagsBits.SendMessagesInThreads
           ]
         }
       ];

      const channelVisi = await interaction.guild.channels.create({
        name: `👀・${salon}`,
        type: ChannelType.GuildText,
        parent: category.id,
        permissionOverwrites
      });

      await interaction.editReply({
        content: `*Le salon <#${channelVisi.id}> a été créé avec succès !*`
      });
      
    } catch (error) {
      console.error('Erreur dans addvisibility:', error);
      
      if (interaction.deferred) {
        await interaction.editReply({ 
          content: `Erreur lors de la création du salon : ${error.message}` 
        });
      } else {
        await interaction.reply({ 
          content: `Erreur lors de la création du salon : ${error.message}`,
          flags: MessageFlags.Ephemeral 
        });
      }
    }
  }
};