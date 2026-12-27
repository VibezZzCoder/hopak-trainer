# Hopak Trainer

**Learn the hopak, move by move, with a 3D dancer.**

<p align="center"><img src="docs/squat-kicks.gif" width="880" alt="Hopak Trainer showing squat kicks with a long lunge: the 3D dancer kicks from a low squat on a granite terrace above the Moscow river, with fading afterimages and numbered footprints, beside the app's playback controls."></p>

▶ **Open the app: <https://vibezzzcoder.github.io/hopak-trainer/>**. It runs in the browser on phones,
tablets and computers, in portrait or landscape, by touch or mouse. Nothing to install,
no account, free.

Every move is studied frame by frame from one film: the Alexandrov Ensemble's soldiers'
dance of 1965, one of the most famous hopak performances ever filmed. The app shows the
whole dance, the solos, the duets and the group steps, as a 3D dancer you can turn, slow
down and follow.

## What you can do

<p align="center"><img src="docs/desktop-and-phone.png" width="800" alt="The app on a computer and on a phone: the same squat kick on the Moscow 1965 terrace, with the move list, playback speed, Follow along and view buttons."></p>

- **Pick any move** from the list, in English with the Ukrainian name where one is known.
- **Turn the dancer** by dragging, and zoom in. See a step from the front, the side or above.
- **Slow it down** to a quarter speed, loop it, or step through it pose by pose.
  1× is the real speed of the dance.
- **Follow along**: a count-in and a beat, then every move in order, a few times each.
  It doubles as a cardio workout.
- **See how a move flows** with trails: afterimages, key poses left behind, ribbons drawn
  by the hands or feet, numbered footprints, and a preview of the next pose.
- **Choose a look**: Moscow 1965 (a detailed dancer on the Lenin Hills terrace where the
  film was shot, the default where the device can run it smoothly), the Fortress, the hopak costume,
  a plain mannequin, a blueprint or a spotlit stage.
- **Learn the women's part too**: twelve moves, from a calm ribbon walk to a leap, danced by
  Zlata or Kalyna. Pick Man or Woman on the title screen, or tap the face at the bottom left.
- **Change the place**: the terrace, or a log fortress above the river, at sunset or at night by
  the bonfires, where the two women dance behind him.
- **Tell left from right** at a glance: the red boot is the dancer's left, the green boot
  the right. Mirror the move if you learn better facing it.
- **Watch the original film** from the title screen (it plays in YouTube's own player).

## How accurate is it?

Most moves are traced from the film, and the app says how each one was made. A few moves
are hard to see in the film (too small, too fast, or hidden behind other dancers). Those
are marked **Estimate**, and each one says which parts are guessed. If you know a move
well and spot something wrong, please open an issue.

## Please dance safely

The hopak is athletic: deep squats, kicks from the squat, jumps and spins. Warm up, start
slowly, and stop if anything hurts. You try the moves at your own risk.

## Using and sharing it

The app is **free**, but it is **not open source**. In short (the [`LICENSE`](LICENSE) is
what counts):

| You may | You may not |
|---|---|
| Use it as much as you like, alone or to teach a class | Sell it, charge for it, or put it behind a paywall or ads |
| Share complete, unchanged copies with the credits intact | Share a changed, renamed or rebranded copy |
| Make videos, streams, screenshots and reviews of it, monetised too | Reuse its code, art or motion data in other work |
| Link to it anywhere | Remove or change the credits or notices |

Credit and a link back are always appreciated. For anything the licence does not cover,
open an issue and ask.

## Your privacy

The app has no accounts, no adverts, no trackers and no cookies, and it sends nothing
anywhere. Everything it needs, the fonts included, comes from the site itself. Your settings
(the look, the trails, the sound) are kept in your own browser. The one exception is the
film: if you press **Watch the 1965 film**, the video loads from YouTube in its
privacy-enhanced player, and YouTube (Google) then sees your visit as it would on its own site.
To report a security problem, see [`SECURITY.md`](SECURITY.md).

## Credits

Created by **Edwin RodMen**:
[GitHub](https://github.com/VibezZzCoder) ·
[YouTube](https://www.youtube.com/@EdwinRodMen) ·
[hopak.erodmen.com](https://hopak.erodmen.com/)

The dance was studied from the Alexandrov Ensemble's 1965 film. This app holds no footage,
pictures or music from that film, and it is not connected with or endorsed by the
ensemble. The hopak itself is a traditional dance and belongs to everyone.

Built with [three.js](https://threejs.org/) (MIT License) and the fonts Unbounded and
Manrope (SIL Open Font License), which keep their own licences. The dancers, their costumes,
the Moscow 1965 terrace, the fortress and the title cartoon are the app's own art: drawn by its
code, or made for it in Blender. The Moscow 1965 dancer's face and the two women start from
[MakeHuman](https://www.makehumancommunity.org/)'s public-domain (CC0) figures.
Full notices: [`NOTICE.md`](NOTICE.md).

## Running it yourself

You need [Node.js](https://nodejs.org/) 18 or newer.

```sh
npm install
npm run dev        # a local copy at http://localhost:5173
npm run build      # the web app in dist/, with LICENSE and NOTICE.md
npm run artifact   # the whole app as one file: dist/standalone.html
```

`npm run check` type-checks the code and `npm run check:data` checks the move data.

Remember that the licence lets you run your own copy, but not share a changed one. If you
use an AI assistant with this repository, [`AGENTS.md`](AGENTS.md) tells it the same.
