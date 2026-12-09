import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import path from "path"
import fs from "fs/promises"
const DB_PATH = path.join(__dirname, "../db.json");

let data = new SlashCommandBuilder().setName("nocurse").setDescription("說最多髒話要請多多").addStringOption(option => option.setName("option").setDescription("On/Off").addChoices({ name: "on", value: "on" }, { name: "off", value: "off" }).setRequired(true));


async function execute(interaction: ChatInputCommandInteraction) {
    if (interaction.member?.user.id != "1113319860760494161") {
        await interaction.reply("https://giphy.com/embed/9x07BxFuLA8jrRB4I8");
        return;
    }
    const enabled = interaction.options.getString("option") === "on" ? 1 : 0;
    const dbRaw = await fs.readFile(DB_PATH, "utf-8");
    const db = JSON.parse(dbRaw);
    const guilds = db.guilds as Record<string, Record<string, number>>;
    const guildId = interaction.guildId!;
    if (!guilds[guildId]) guilds[guildId] = {};
    guilds[guildId]["enabled"] = enabled;
    await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2));
    await interaction.reply(enabled ? "髒話偵測已開啟" : "髒話偵測已關閉");
}
export default { data, execute }