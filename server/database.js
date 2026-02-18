import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;

let db = null;

export async function initializeDatabase() {
  if (db) return db;

  try {
    db = await open({
      filename: './server/database.sqlite',
      driver: sqlite3.Database
    });

    await db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        username TEXT PRIMARY KEY,
        password TEXT NOT NULL,
        role TEXT DEFAULT 'user'
      )
    `);

    // Check and create default users
    const admin = await db.get('SELECT * FROM users WHERE username = ?', ['admin']);
    const itdev = await db.get('SELECT * FROM users WHERE username = ?', ['itdev@wom']);

    if (!admin) {
      const hashedAdminPassword = await bcrypt.hash('admin', SALT_ROUNDS);
      await db.run(
        'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
        ['admin', hashedAdminPassword, 'admin']
      );
      console.log('Created default admin user');
    }

    // Create IT DEV user if doesn't exist
    if (!itdev) {
      const hashedItdevPassword = await bcrypt.hash('itdev@2025', SALT_ROUNDS);
      await db.run(
        'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
        ['itdev@wom', hashedItdevPassword, 'itdev']
      );
      console.log('Created default IT DEV user');
    }

    return db;
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  }
}

// Add function to get user details
export async function getUserDetails(username) {
  try {
    return await db.get(
      'SELECT username, role FROM users WHERE username = ?',
      [username]
    );
  } catch (error) {
    console.error('Error getting user details:', error);
    throw error;
  }
}
