//The song that plays the scale of each tuning (src/abc/Tuning_Scales): the "?" next to the tuning opens it
export const SCALE_TUNE_FILES = {
  "E/A": "01-EA-ChanterScale.abc",
  "D/G": "02-DG-ChanterScale.abc",
  "C/F": "03-CF-ChanterScale.abc",
};

//The instrument class, naming the scale tune of its tuning (see getScaleTuneFile in folktabs-core's instruments/base.js)
export default function withScaleTunes(Instrument, { files = SCALE_TUNE_FILES } = {}) {
  return class InstrumentWithScaleTunes extends Instrument {
    getScaleTuneFile({ tuningKey = this.tuningKey } = {}) {
      return files[tuningKey];
    }
  };
}
