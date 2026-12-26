//The recorded bagpipe keeps its drones in the files of another program than the chanter's. The files are named by pitch,
//so a drone of a pitch cannot share the file of the chanter note of that pitch (E4 is both a drone and a chanter note).
//The drones are in the folder of the shanai (program 111), which the player does not otherwise use.
export const DRONE_PROGRAM = 111;

//A bagpipe's notes stop as the next begins, so the notes fade out quickly (abcjs lets them ring for 0.3 seconds)
export const RELEASE_SECONDS = 0.06;

//The instrument class, with the drones played with the drone program and the notes released quickly
export default function withRecordedBagpipe(Instrument, { droneProgram = DRONE_PROGRAM, releaseSeconds = RELEASE_SECONDS } = {}) {
  return class InstrumentWithRecordedBagpipe extends Instrument {
    constructor(...args) {
      super(...args);
      this.releaseSeconds = releaseSeconds;
    }

    addDronesToSequence(options = {}) {
      return super.addDronesToSequence({ ...options, program: droneProgram });
    }
  };
}
