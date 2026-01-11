import * as hz from 'horizon/core';
import { PBS } from 'PlayerBaseStore';

const batHitEvent = new hz.NetworkEvent<{}>('batHitEvent');

class Bat extends hz.Component<typeof Bat> {
  static propsDefinition = {
    forceStrength: { type: hz.PropTypes.Number, default: 10 },
    forceDistance: { type: hz.PropTypes.Number, default: 2 },
    hitSound: {type: hz.PropTypes.Entity}
  };

  private last_hit: number = 0;
  private grabbing?: hz.Player;

  start() {
    this.connectCodeBlockEvent(this.entity, hz.CodeBlockEvents.OnGrabStart, (_, player) => {
      this.grabbing = player;

      this.connectNetworkEvent(player, batHitEvent, () => {
        if (Date.now() - this.last_hit >= 1000 && this.grabbing) {
          this.last_hit = Date.now();
          this.batHit();
        }
      });
    });

    this.connectCodeBlockEvent(this.entity, hz.CodeBlockEvents.OnGrabEnd, () => {
      this.grabbing = undefined;
    });
  }

  batHit() {
    // testing some sounds
    const soundRecord = this.props.hitSound!.as(hz.AudioGizmo);
    soundRecord.play();

    const posicionBate = this.entity.position.get();

    const jugadores = this.world.getPlayers().filter(jugador => jugador.id !== this.grabbing!.id);

    jugadores.forEach(jugador => {
      const distancia = posicionBate.distance(jugador.position.get());
      if (distancia <= this.props.forceDistance!) {
        
        const meme = PBS.playerMap.get(jugador)!.meme_stole;
        if(meme) meme.as(hz.GrabbableEntity).forceRelease();

        // I don't know why but it doesn't working as I expected (maybe applyForce is broken)
        const direccion = jugador.position.get().sub(posicionBate).normalize();
        const fuerza = direccion.mul(this.props.forceStrength!);
        jugador.applyForce(fuerza);
      }
    });
  }
}

hz.Component.register(Bat);