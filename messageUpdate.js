const { EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

module.exports = {
  name: 'messageUpdate',
  once: false,
  start: true,
  async execute(client, oldMessage, newMessage) {

    try {

      if (oldMessage.partial) oldMessage = await oldMessage.fetch();
      if (newMessage.partial) newMessage = await newMessage.fetch();

      if (!oldMessage.author || oldMessage.author.bot || oldMessage.content === newMessage.content) return;

      
      const data = client.db('guild', oldMessage.guild.id);

      if (!data?.ChannelLogs?.Logger) {
        data.ChannelLogs.Logger = ''
        client.save('guild', message.guild.id)
      }

      const oldMessageContent = oldMessage.content || 'Message vide';
      const newMessageContent = newMessage.content || 'Message vide';

      const truncateContent = (content) => {
        return content.length > 1018 ? content.slice(0, 1018) + '...' : content;
      };

      const truncatedOldContent = truncateContent(oldMessageContent);
      const truncatedNewContent = truncateContent(newMessageContent);

      const embed = new EmbedBuilder()
        .setAuthor({ name: oldMessage.author.username, iconURL: oldMessage.author.displayAvatarURL() })
        .setDescription(`**✏️・Message envoyé par ${oldMessage.author} modifié dans ${oldMessage.channel}. [Aller au message](https://discord.com/channels/${oldMessage.guild.id}/${oldMessage.channel.id}/${oldMessage.id})**`)
        .setColor(client.color)
        .setFooter({ text: client.config.footer.server, iconURL: client.config.footer.logo })
        .setTimestamp()
        .addFields(
          { name: '**Ancien**', value: truncatedOldContent },
          { name: '**Nouveau**', value: truncatedNewContent }
        );

      await oldMessage.guild.channels.cache.get(data?.ChannelLogs['Logger'])?.send({ embeds: [embed] });

    } catch (err) {
      return console.log('Erreur lors de la gestion de messageUpdate:', err);
    }
  },
};