import * as hz from 'horizon/core';

const playerRegisteredEvent = new hz.LocalEvent<{ player: hz.Player, base_name: string }>('playerRegisteredEvent');
const playerUnregisteredEvent = new hz.LocalEvent<{ base_name: string }>('playerUnregisteredEvent');

const barrierEvent = new hz.LocalEvent<{base_name: string, locked: boolean}>('barrierEvent');

class CloseButtonUpdater extends hz.Component<typeof CloseButtonUpdater> {
  static propsDefinition = {button: {type: hz.PropTypes.Entity}, base: {type: hz.PropTypes.Entity}, text_: {type: hz.PropTypes.Entity}};

  // I love mixing between snake_case and camelCase
  private counter: number = 25;
  private intervalID?: number;
  private is_running: boolean = false;
  private playerAsociated?: hz.Player;

  changeColor = (activated: boolean) => {
    const color = activated ? new hz.Color(1,1,0) : hz.Color.red;
    this.props.button!.as(hz.MeshEntity).style.tintColor.set(color);
  }

  updateText = (new_text: string) => {
    this.props.text_!.as(hz.TextGizmo).text.set(new_text);
  }

  restartCounter = () => {
    if(this.intervalID) this.async.clearInterval(this.intervalID);
    this.intervalID = undefined;
    this.changeColor(true);
    this.is_running = false;
    this.updateText(`Lock Base`);
    this.sendBarrierEvent(false);
  }

  startCounter = () => {
    if(this.is_running) return;
    this.sendBarrierEvent(true);
    this.is_running = true;
    this.updateText(`Locked:\n${this.counter}s`);

    this.intervalID = this.async.setInterval(() => {
      this.counter--;
      this.updateText(`Locked:\n${this.counter}s`);
      if(this.counter < 0) {
        this.restartCounter();
        this.counter = 60;
        return;
      }
    }, 1000);
  }

  sendBarrierEvent = (locked: boolean) => {
    this.sendLocalEvent(this.props.base!, barrierEvent, { base_name: this.props.base!.name.get(), locked: locked });
  }

  start() {
    this.connectLocalEvent(this.props.base!, playerRegisteredEvent, (data) => {
      if (data.base_name !== this.props.base!.name.get()) return;
      this.counter = 25;
      
      this.changeColor(false);
      this.playerAsociated = data.player;
      this.startCounter();
    });
    
    this.connectLocalEvent(this.props.base!, playerUnregisteredEvent, (data) => {
      if (data.base_name !== this.props.base!.name.get()) return;
      this.changeColor(true);
      this.playerAsociated = undefined;
      this.restartCounter();
    });

    this.connectCodeBlockEvent(this.entity, hz.CodeBlockEvents.OnPlayerEnterTrigger, (player) => {
      if(this.playerAsociated !== player) return;
      this.changeColor(false);
      this.startCounter();
    });
  }
}
hz.Component.register(CloseButtonUpdater);