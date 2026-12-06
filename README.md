# Hangman

A friendly word guessing game in the browser. Live at [hangman.shyammakwana.com](https://hangman.shyammakwana.com).

I first made Hangman as a small project to learn Python, React and plain JavaScript, one version in each. This is the browser version I kept working on.

## Features

- Guess with the on screen keyboard or your own keyboard
- A drawing that grows with every miss, in classic, snowman or balloon style
- Seven word categories and three difficulty levels
- Hints that show a letter for the price of one life
- A daily word that is the same for everyone on the same date
- Streaks and stats saved in your browser
- Share your result as text without giving the word away
- Play with a friend: one person types a secret word, the other guesses
- Light and dark themes, and calmer motion if your device asks for it

## Run it

```bash
npm install
npm run dev
```

The game runs at http://localhost:5188. Run the tests with `npm test`.

## Deploy

```bash
npm run deploy
```

This builds the site and publishes it to Cloudflare Workers.
