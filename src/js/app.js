import _ from 'lodash';
import abcTransposer from "abc-transposer";
import "../scss/app.scss";
import config from "config";
import tippy from 'tippy.js';
import ldCover from "ldcover/dist/ldcv.min.js";
import abcjs from "folktabs-core/src/js/abcjs";
import "folktabs-core/src/js/abcjs/abcjs-audio.css";
import "folktabs-core/src/scss/audio.css";
import "folktabs-core/src/scss/vanilla-js-dropdown.css";
import ABCSongs from "folktabs-core/src/js/songs";
import ABCSong from "folktabs-core/src/js/song";
import ABCPlayer from "folktabs-core/src/js/player";
import Sackpipa from "folktabs-core/src/js/instruments/sackpipa";
import Storage from "folktabs-core/src/js/storage";
import HPS from "folktabs-core/src/js/hps";
import StateManagement from "folktabs-core/src/js/state";
import { bindFitControls } from "folktabs-core/src/js/fit-controls";
import "tippy.js/dist/tippy.css";
import CustomSelect from "folktabs-core/src/js/vanilla-js-dropdown";
import { bundledTunes } from "./abc-library";
import withRecordedBagpipe from "./recorded-bagpipe";
import withScaleTunes from "./scale-tunes";
import "ldcover/dist/ldcv.min.css";
import "lite-youtube-embed/src/lite-yt-embed.css";
import "lite-youtube-embed/src/lite-yt-embed.js";

//the recorded bagpipe: its drones are in the files of another program, and its notes are released quickly;
//and the scale of each tuning, which the "?" next to the tuning opens
const Instrument = withScaleTunes(withRecordedBagpipe(Sackpipa));

const stateMgr = new StateManagement({options: config});
const songs = new ABCSongs({
  ioc: {
    ABCSong,
    Storage,
  },
  bundledTunes,
});
const abcPlayer = new ABCPlayer({
  abcjs,
  abcTransposer,
  songs,
  ioc: {//classes that need instantation (inversion of control)
    Instrument,
    HPS,
    CustomSelect,
    ldCover,
    Storage,
    tippy,
  },
  stateMgr,
  options: config
});
abcPlayer.load().then(({player}) => {
  player.tooltipify();
  //Fit transposes the song to the tuning (in memory), and Save keeps a copy of it
  bindFitControls({player});
});

//Keeps the app for offline use, and lets it be installed (the service worker is built by webpack in production)
if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}
