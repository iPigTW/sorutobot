import { ChatInputCommandInteraction, CommandInteraction, SlashCommandBuilder } from "discord.js";
import { promises as fs } from "fs";
import path from "path";

const DB_PATH = path.join(__dirname, "../db.json");
let data = new SlashCommandBuilder().setName("react").setDescription("👀👀👀👀👀👀").addUserOption(option =>
    option.setName("user").setDescription("The user to react to").setRequired(true)
).addStringOption(option => option.setName("reaction").setDescription("The reaction to react").setRequired(true));

async function execute(interaction: ChatInputCommandInteraction) {
    if (interaction.member?.user.id != "1113319860760494161") {
        await interaction.reply("https://giphy.com/embed/9x07BxFuLA8jrRB4I8");
        return;
    }

    const dbRaw = await fs.readFile(DB_PATH, "utf-8");
    const db = JSON.parse(dbRaw);
    const guilds = db.guilds as Record<string, Record<string, string>>;

    const userId = interaction.options.getUser("user")?.id!;
    const guildId = interaction.guildId!;
    const reaction = guilds[guildId]?.[userId];

    if (reaction) {
        delete guilds[guildId][userId];
        await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2));
        await interaction.reply("👀👀👀👀關閉");
    } else {
        if (!guilds[guildId]) guilds[guildId] = {};
        guilds[guildId][userId] = interaction.options.getString("reaction")!;
        await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2));
        await interaction.reply("👀👀👀👀開始");
    }
}

export default { data, execute }