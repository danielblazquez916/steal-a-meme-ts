// import {eventRegistry} from 'EventManager';
import * as hz from 'horizon/core';

const playerRegisteredEvent = new hz.LocalEvent<{ player: hz.Player, base_name: string }>('playerRegisteredEvent');
const playerUnregisteredEvent = new hz.LocalEvent<{ base_name: string }>('playerUnregisteredEvent');

class SignNameUpdater extends hz.Component<typeof SignNameUpdater> {
  static propsDefinition = {base: {type: hz.PropTypes.Entity}};

  start() {
    // when the player joins, his name is saved in the sign
    this.connectLocalEvent(
      this.props.base!,
      playerRegisteredEvent,
      (data) => {
        if (data.base_name !== this.props.base!.name.get()) return;
        this.setName(`${data.player.name.get()}'s Base`);
      }
    );

    // and when he leaves, we reset
    this.connectLocalEvent(
      this.props.base!,
      playerUnregisteredEvent,
      (data) => {
        if (data.base_name !== this.props.base!.name.get()) return;
        this.setName('Empty Base');
      }
    );
  }

  setName = (name: string) => {
    const name_ = this.entity!.as(hz.TextGizmo);
    name_.text.set(name);
  }
}
hz.Component.register(SignNameUpdater);