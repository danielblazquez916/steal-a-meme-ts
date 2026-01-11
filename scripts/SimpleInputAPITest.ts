import {
  ButtonIcon,
  PlayerControls,
  PlayerInput,
  PlayerInputAction,
} from 'horizon/core';
import * as hz from 'horizon/core';

const batHitEvent = new hz.NetworkEvent<{}>('batHitEvent');

export class SimpleInputAPITest extends hz.Component {
  static propsDefinition = {};

  batHitInput?: PlayerInput;
  private can_hit: boolean = true;

  start() {
    if (this.world.getServerPlayer() === this.entity.owner.get()) return;

    this.batHitInput = PlayerControls.connectLocalInput(
      PlayerInputAction.RightTrigger,
      ButtonIcon.Punch,
      this,
      { preferredButtonPlacement: hz.ButtonPlacement.Default },
    );

    this.batHitInput.registerCallback((action, pressed) => {
      if(pressed && this.can_hit) {
        this.sendNetworkEvent(this.entity.owner.get(), batHitEvent, {});

        this.entity.owner.get().playAvatarGripPoseAnimationByName(hz.AvatarGripPoseAnimationNames.Fire);
        this.can_hit = false;
        this.async.setTimeout(() => {
          this.can_hit = true;
        }, 1000);
      }
    });
  }
}

hz.Component.register(SimpleInputAPITest);