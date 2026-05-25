const { EmbedBuilder } = require('discord.js');

module.exports = {
  name: 'messageDelete',
  once: false,
  start: true,
  async execute(client, message) {
    try {

      if (message.partial) return;
      if (!message.author || message.author.bot) return;

      const data = client.db('guild', message.guild.id);
      if (!data?.ChannelLogs.Logger) {
        data.ChannelLogs.Logger = ''
        client.save('guild', message.guild.id);
      }

      const maxContentLength = 1024;
      let messageContent = message.content || (message.pinned ? ' ' : 'Système message épinglé supprimé.');
      if (messageContent.length > maxContentLength) {
        messageContent = `${messageContent.slice(0, maxContentLength - 3)}...`;
      }

      const embed = new EmbedBuilder()
        .setAuthor({ name: message.author.username, iconURL: message.author.displayAvatarURL() })
        .setDescription(`**🗑️・Message envoyé par ${message.author} supprimé dans ${message.channel}.**`)
        .addFields([{ name: 'Contenu', value: messageContent }])
        .setFooter({ text: client.config.footer.server, iconURL: client.config.footer.logo })
        .setTimestamp()
        .setColor(client.color);

      await message.guild.channels.cache.get(data?.ChannelLogs['Logger'])?.send({ embeds: [embed] });

    } catch (err) {
      console.error('Erreur lors de la gestion de messageDelete:', err);
    }
  },
};
