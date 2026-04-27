import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { getDbConnection, sql } from './src/lib/db';
import { authenticateLDAP } from './src/lib/ldap';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', database: 'sqlserver' });
  });

  // Convert PHP login logic to Node.js
  app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    
    // Bypass for specified default credentials (Demo/Dev only)
    if (username === 'wallada.pras' && password === 'Mmc#2026') {
      return res.json({ 
        user: { 
          username: 'wallada.pras', 
          displayName: 'Wallada Prasatkul',
          role: 'Administrator'
        } 
      });
    }

    if (!username || !password) {
      return res.status(400).json({ error: 'กรุณากรอกชื่อผู้ใช้งานและรหัสผ่าน' });
    }

    try {
      // 1. Authenticate with LDAP (LDAP Bind)
      // Note: In development/demo, you might want to wrap this in a check 
      // if LDAP_URL is defined to avoid timeout/errors if the server isn't reachable
      if (!process.env.LDAP_URL) {
        return res.status(500).json({ error: 'LDAP Server is not configured' });
      }

      const ldapUser = await authenticateLDAP(username, password);

      // 2. Sync with local database (Employees table)
      const pool = await getDbConnection();
      
      // Check if user exists (source = 'ad')
      let dbUserResult = await pool.request()
        .input('email', sql.NVarChar, ldapUser.email)
        .query("SELECT * FROM Employees WHERE email = @email AND source = 'ad'");

      let currentUser;

      if (dbUserResult.recordset.length === 0) {
        // Create new user if not exists (Equivalent to Employee::create in PHP)
        const placeholderPassword = await bcrypt.hash(Math.random().toString(36), 10);
        
        await pool.request()
          .input('username', sql.NVarChar, ldapUser.username)
          .input('email', sql.NVarChar, ldapUser.email)
          .input('first_name', sql.NVarChar, ldapUser.firstName)
          .input('last_name', sql.NVarChar, ldapUser.lastName)
          .input('employee_code', sql.NVarChar, ldapUser.employeeCode)
          .input('password', sql.NVarChar, placeholderPassword)
          .input('role', sql.NVarChar, '3')
          .input('status', sql.NVarChar, '1')
          .input('source', sql.NVarChar, 'ad')
          .query(`
            INSERT INTO Employees (username, email, first_name, last_name, employee_code, password, role, status, source)
            VALUES (@username, @email, @first_name, @last_name, @employee_code, @password, @role, @status, @source)
          `);
        
        currentUser = {
          username: ldapUser.username,
          displayName: `${ldapUser.firstName} ${ldapUser.lastName}`,
          role: '3'
        };
      } else {
        const dbUser = dbUserResult.recordset[0];
        currentUser = {
          username: dbUser.username,
          displayName: `${dbUser.first_name} ${dbUser.last_name}`,
          role: dbUser.role
        };
      }

      res.json({ user: currentUser });

    } catch (err: any) {
      console.error('Login Error:', err);
      // Logic for LDAP Bind failure
      if (err.message && (err.message.includes('th้') || err.message.includes('incorrect') || err.message.includes('ถูกต้อง'))) {
        return res.status(401).json({ error: 'User หรือ Password ไม่ถูกต้อง' });
      }
      res.status(500).json({ error: err.message || 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ' });
    }
  });

  // Example Customers API
  app.get('/api/customers', async (req, res) => {
    try {
      const pool = await getDbConnection();
      const result = await pool.request().query('SELECT * FROM Customers');
      res.json(result.recordset);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch customers' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
