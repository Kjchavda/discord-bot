import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('data/bot.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS guild_settings (
    guild_id TEXT PRIMARY KEY,
    focus_category_id TEXT,
    pomo_category_id TEXT
  )
`);

function getCategoryColumn(roomType) {
	switch (roomType) {
		case 'focus':
			return 'focus_category_id';
		case 'pomo':
			return 'pomo_category_id';
		default:
			throw new TypeError(`Unsupported room type: ${roomType}`);
	}
}

export function getCategoryId(roomType, guildId) {
	const column = getCategoryColumn(roomType);
	const row = db.prepare(`SELECT ${column} FROM guild_settings WHERE guild_id = ?`).get(guildId);
	return row?.[column] ?? null;
}

export function setCategoryId(roomType, guildId, categoryId) {
	const column = getCategoryColumn(roomType);
	db.prepare(`
		INSERT INTO guild_settings (guild_id, ${column})
		VALUES (?, ?)
		ON CONFLICT(guild_id) DO UPDATE SET ${column} = excluded.${column}
	`).run(guildId, categoryId);
}

export function clearCategoryId(roomType, guildId) {
	const column = getCategoryColumn(roomType);
	db.prepare(`UPDATE guild_settings SET ${column} = NULL WHERE guild_id = ?`).run(guildId);
}

