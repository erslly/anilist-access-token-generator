import { AniListTokenGenerator } from './AniListTokenGenerator.js';

async function main() {
    const generator = new AniListTokenGenerator();

    try {
      const token = await generator.generateToken();
    } catch (error) {
      console.error('Tokeni olusturamadim', error);
    }
}

main();