import * as hz from 'horizon/core';

const playerRegisteredEvent = new hz.LocalEvent<{ player: hz.Player, base_name: string }>('playerRegisteredEvent');

class TeleportPlayer extends hz.Component<typeof TeleportPlayer> {
  static propsDefinition = {base: {type: hz.PropTypes.Entity}};

  start() {
    this.connectLocalEvent(
      this.props.base!,
      playerRegisteredEvent,
      (data) => {
        if (data.base_name !== this.props.base!.name.get()) return;
        const sP = this.entity.as(hz.SpawnPointGizmo);
        sP.teleportPlayer(data.player);
        console.log(`Jugador ${data.player.name.get()} teletransportado a ${data.base_name}!`);
      }
    );
  }
}
hz.Component.register(TeleportPlayer);