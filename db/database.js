import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync('data/bot.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS guild_settings (
    guild_id TEXT PRIMARY KEY,
    focus_category_id TEXT,
    pomo_category_id TEXT
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS user_todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    item TEXT NOT NULL,
    description TEXT,
    done INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS idx_user_todos_user_id ON user_todos(user_id);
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

export function getUserTodos(userId) {
	const rows = db.prepare(`
		SELECT id, item, description, done
		FROM user_todos
		WHERE user_id = ?
		ORDER BY id ASC
	`).all(userId);

	return rows.map((row) => ({
		id: row.id,
		item: row.item,
		description: row.description,
		done: Boolean(row.done),
	}));
}

export function addUserTodo(userId, item, description = null) {
	db.prepare(`
		INSERT INTO user_todos (user_id, item, description, done)
		VALUES (?, ?, ?, 0)
	`).run(userId, item, description);
}

export function markTodoDone(todoId) {
	db.prepare('UPDATE user_todos SET done = 1 WHERE id = ?').run(todoId);
}

export function deleteTodoById(todoId) {
	db.prepare('DELETE FROM user_todos WHERE id = ?').run(todoId);
}

export function deleteCheckedTodos(userId) {
	const result = db.prepare('DELETE FROM user_todos WHERE user_id = ? AND done = 1').run(userId);
	return result.changes;
}

export function deleteAllTodos(userId) {
	const result = db.prepare('DELETE FROM user_todos WHERE user_id = ?').run(userId);
	return result.changes;
}
