import * as readline from 'readline';
import axios from 'axios';
import * as http from 'http';

export class AniListTokenGenerator {
  private clientId: string = '';
  private clientSecret: string = '';
  private redirectUri: string = 'http://localhost:3001/callback';
  private rl: readline.Interface;
  private server: http.Server | null = null;

  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  private timeFormat(): string {
    return new Date().toLocaleTimeString();
  }

  async generateToken(): Promise<string> {
    const line = '─';
    console.log([
      `${this.timeFormat()} 🎉 Anilist access token generator ready for use`,
      `${this.timeFormat()} 👉 Visit on GitHub: https://github.com/erslly/anilist-access-token-generator`,
    ].join("\n"));
    console.log(line.repeat(100));
    console.log('First, you need to create an application from the AniList Developer page.');
    console.log('https://anilist.co/settings/developer\n');

    await this.getClientCredentials();

    const authUrl = this.createAuthorizationUrl();
    
    console.log('\nOpen this URL in your browser');
    console.log('=' .repeat(50));
    console.log(authUrl);
    console.log('=' .repeat(50));
    console.log('\nWaiting for the authorization code....');
    
    try {
      const authCode = await this.waitForCallback();
      const token = await this.exchangeCodeForToken(authCode);
      
      console.log('\n Access Token Successfully Retrieved!!!><');
      console.log('Token:', token);
      
      this.rl.close();
      return token;
    } catch (error) {
      console.error('\n Error:', error);
      this.rl.close();
      throw error;
    }
  }

  private createAuthorizationUrl(): string {
    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      response_type: 'code'
    });
    
    return `https://anilist.co/api/v2/oauth/authorize?${params.toString()}`;
  }

  private async waitForCallback(): Promise<string> {
    return new Promise((resolve, reject) => {
      let resolved = false;
      
      this.server = http.createServer((req, res) => {
        if (resolved) return;
        
        console.log(`request receivedı ${req.url}`);

        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

        if (req.method === 'OPTIONS') {
          res.writeHead(200);
          res.end();
          return;
        }

        if (req.url && req.url.startsWith('/callback')) {
          try {
            const urlObj = new URL(req.url, `http://localhost:3001`);
            const code = urlObj.searchParams.get('code');
            const error = urlObj.searchParams.get('error');
            
            console.log(`Code ${code}`);
            console.log(`Error ${error}`);
            
            if (error) {
              res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
              res.end(`
                <!DOCTYPE html>
                <html>
                  <head>
                    <meta charset="utf-8">
                    <title>OAuth Error</title>
                    <style>
                      body { font-family: Arial, sans-serif; margin: 50px; text-align: center; }
                      .error { color: #d32f2f; }
                    </style>
                  </head>
                  <body>
                    <h2 class="error">OAuth Error</h2>
                    <p>Hata: ${error}</p>
                    <p>Close this window</p>
                    <script>
                      setTimeout(() => window.close(), 3000);
                    </script>
                  </body>
                </html>
              `);
              
              if (!resolved) {
                resolved = true;
                this.cleanup();
                reject(new Error(`OAuth error: ${error}`));
              }
              return;
            }
            
            if (code) {
              res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
              res.end(`
                <!DOCTYPE html>
                <html>
                  <head>
                    <meta charset="utf-8">
                    <title>Authorization Successfuly</title>
                    <style>
                      body { font-family: Arial, sans-serif; margin: 50px; text-align: center; }
                      .success { color: #2e7d32; }
                      .code { background: #f5f5f5; padding: 10px; border-radius: 5px; word-break: break-all; }
                    </style>
                  </head>
                  <body>
                    <h2 class="success">Authorization code received</h2>
                    <div class="code">${code}</div>
                    <p>TI'm getting the token, wait a moment.</p>
                    <p>Kapat simdi pencereyi</p>
                    <script>
                      setTimeout(() => window.close(), 5000);
                    </script>
                  </body>
                </html>
              `);
              
              if (!resolved) {
                resolved = true;
                this.cleanup();
                resolve(code);
              }
            } else {
              res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
              res.end(`
                <!DOCTYPE html>
                <html>
                  <head>
                    <meta charset="utf-8">
                    <title>Error</title>
                    <style>
                      body { font-family: Arial, sans-serif; margin: 50px; text-align: center; }
                      .error { color: #d32f2f; }
                    </style>
                  </head>
                  <body>
                    <h2 class="error">Error</h2>
                    <p>Authorization code not found</p>
                    <p>URL: ${req.url}</p>
                    <p>kapat simdi pencereyei</p>
                  </body>
                </html>
              `);
              
              if (!resolved) {
                resolved = true;
                this.cleanup();
                reject(new Error('Authorization code not found'));
              }
            }
          } catch (parseError) {
            console.error('URL could not be parsed', parseError);
            res.writeHead(500, { 'Content-Type': 'text/plain' });
            res.end('server hatası');
            
            if (!resolved) {
              resolved = true;
              this.cleanup();
              reject(new Error(`URL could not be parsed ${parseError}`));
            }
          }
        } else {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end(`
            <!DOCTYPE html>
            <html>
              <head>
                <meta charset="utf-8">
                <title>AniList OAuth Callback</title>
              </head>
              <body>
                <h2>AniList OAuth Callback Server</h2>
                <p>AAuthorization pending....</p>
              </body>
            </html>
          `);
        }
      });
      
      this.server.listen(3001, () => {
        console.log('callback server started (http://localhost:3001)');
      });
      setTimeout(() => {
        if (!resolved) {
          resolved = true;
          this.cleanup();
          reject(new Error('*timeout Authorization token could not be obtained within 5 minutes.'));
        }
      }, 5 * 60 * 1000);
    });
  }

  private cleanup(): void {
    if (this.server) {
      this.server.close();
      this.server = null;
    }
  }

  private async exchangeCodeForToken(authCode: string): Promise<string> {
    console.log("I'm getting an access token...");
    
    try {
      const requestData = {
        grant_type: 'authorization_code',
        client_id: this.clientId,
        client_secret: this.clientSecret,
        redirect_uri: this.redirectUri,
        code: authCode
      };
      
      console.log('Token request data', {
        ...requestData,
        client_secret: '[HIDDEN]'
      });
      
      const response = await axios.post('https://anilist.co/api/v2/oauth/token', 
        requestData,
        {
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          timeout: 10000 
        }
      );
      
      console.log('Response status', response.status);
      console.log('Response data', response.data);
      
      if (response.data && response.data.access_token) {
        return response.data.access_token;
      } else {
        throw new Error("I couldn't find the access token in the response.");
      }
    } catch (error: any) {
      console.error('token error', error);
      
      if (error.response) {
        console.error('Response status', error.response.status);
        console.error('Response data', error.response.data);
        throw new Error(`token error ${JSON.stringify(error.response.data)}`);
      } else if (error.request) {
        console.error('request hatasi', error.request);
        throw new Error('anilist api yarragi yedi');
      } else {
        throw new Error(`token error ${error.message}`);
      }
    }
  }

  private async getClientCredentials(): Promise<void> {
    console.log('Enter the client information on the developer portal.\n');
    
    this.clientId = await this.question('Client ID: ');
    if (!this.clientId.trim()) {
      throw new Error('Do you think the client ID could be empty?');
    }
    
    this.clientSecret = await this.question('Client Secret: ');
    if (!this.clientSecret.trim()) {
      throw new Error('Do you think the client secret could be empty?');
    }
    
    console.log('\nI have recorded the client information.');
    console.log(`Client ID ${this.clientId}`);
    console.log(`Redirect URI ${this.redirectUri}`);
  }

  private question(query: string): Promise<string> {
    return new Promise((resolve) => {
      this.rl.question(query, resolve);
    });
  }
}

async function main() {
  try {
    const generator = new AniListTokenGenerator();
    const token = await generator.generateToken();
    
    console.log('\n SUCCESSFUL');
    console.log('=' .repeat(50));
    console.log('Access Token:', token);
    console.log('=' .repeat(50));
    console.log('\nGüvenli bir yerde sakla sunu allah icin iflahim sikildi amk');
    console.log('1 yil boyunca gecerli');
    console.log('\ntokeni deniyorum....');
    await testToken(token);
    
  } catch (error) {
    console.error('\nbi hata olustu', error);
    process.exit(1);
  }
}

async function testToken(token: string): Promise<void> {
  try {
    const query = `
      query {
        Viewer {
          id
          name
          avatar {
            large
          }
        }
      }
    `;
    
    const response = await axios.post('https://graphql.anilist.co', {
      query: query
    }, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });
    
    if (response.data && response.data.data && response.data.data.Viewer) {
      const user = response.data.data.Viewer;
      console.log('Tokenin calısıyorrrrr!');
      console.log(`Kullanici ${user.name} (ID: ${user.id})`);
    } else {
      console.log('Tokeni aldim ama deneyemedim');
    }
  } catch (error) {
    console.log('Tokeni aldım ama yere düsürdüm üzgünüm', error);
  }
}
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}