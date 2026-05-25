const { EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

module.exports = {
  name: 'guildDelete',
  once: false,
  start: true,
  async execute(client, guild) {

    if (client.db('guild', guild.id)) client.delete('guild', guild.id);
    if (client.db('ticket', guild.id)) client.delete('ticket', guild.id);
    
  }
};
