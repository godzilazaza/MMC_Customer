import ldap from 'ldapjs';
import dotenv from 'dotenv';

dotenv.config();

export interface LdapUserInfo {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
}

export async function authenticateLDAP(username: string, password: string): Promise<LdapUserInfo> {
  return new Promise((resolve, reject) => {
    const client = ldap.createClient({
      url: process.env.LDAP_URL || '',
      timeout: 5000,
      connectTimeout: 5000,
    });

    const userDn = `${username}@${process.env.LDAP_DOMAIN}`;

    client.bind(userDn, password, (err) => {
      if (err) {
        client.destroy();
        return reject(new Error('ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง'));
      }

      // If bind successful, search for user attributes
      const searchOptions: ldap.SearchOptions = {
        filter: `(sAMAccountName=${username})`,
        scope: 'sub',
        attributes: ['mail', 'givenName', 'sn', 'employeeid'],
      };

      client.search(process.env.LDAP_BASE_DN || '', searchOptions, (searchErr, res) => {
        if (searchErr) {
          client.destroy();
          return reject(new Error('ไม่สามารถค้นหาข้อมูลใน AD ได้'));
        }

        let userFound = false;
        const userInfo: Partial<LdapUserInfo> = { username };

        res.on('searchEntry', (entry) => {
          userFound = true;
          const attrs = entry.attributes.reduce((acc: any, attr) => {
            acc[attr.type] = attr.values[0];
            return acc;
          }, {});

          userInfo.email = attrs.mail || `${username}@metrocat.com`;
          userInfo.firstName = attrs.givenName || username;
          userInfo.lastName = attrs.sn || '';
          userInfo.employeeCode = attrs.employeeid || '';
        });

        res.on('error', (resErr) => {
          client.destroy();
          reject(new Error('LDAP Search Error: ' + resErr.message));
        });

        res.on('end', () => {
          client.destroy();
          if (!userFound) {
            reject(new Error('ไม่พบข้อมูลผู้ใช้งานในระบบ AD'));
          } else {
            resolve(userInfo as LdapUserInfo);
          }
        });
      });
    });
  });
}
