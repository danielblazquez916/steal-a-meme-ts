import * as hz from 'horizon/core';

const saveMemeInfoClient = new hz.NetworkEvent<{ info: {id: string, name: string, price: number} }>('saveMemeInfoClient');
const sellDialogActivatedEvent = new hz.LocalEvent<{info: {id: string, name: string, price: number}}>('sellDialogActivatedEvent');
const clearMemeIdEvent = new hz.NetworkEvent<{}>('clearMemeIdEvent');

class SellDisplayUpdated extends hz.Component<typeof SellDisplayUpdated> {
  static propsDefinition = {};

  sellInput?: hz.PlayerInput;
  memeSaved?: {id: string, name: string, price: number}

  connect() {
    // Maps to the F button on desktop
    this.sellInput = hz.PlayerControls.connectLocalInput(
      hz.PlayerInputAction.RightSecondary,
      hz.ButtonIcon.Special,
      this,
      { preferredButtonPlacement: hz.ButtonPlacement.Center },
    );
    this.sellInput.registerCallback((action, pressed) => {
      if(!this.memeSaved) return;
      this.disconnect();
      this.sendLocalEvent(this.entity.owner.get(), sellDialogActivatedEvent, {info: this.memeSaved});
    });
  }

  disconnect() {
    this.sellInput?.disconnect();
  }

  start() {
    if (this.world.getServerPlayer() === this.entity.owner.get()) return;

    this.connectNetworkEvent(
      this.entity.parent.get()!,
      clearMemeIdEvent,
      () => {this.memeSaved = undefined;}
    );

    this.connectNetworkEvent(
      this.entity.parent.get()!, 
      saveMemeInfoClient,
      (data) => {
        this.memeSaved = {id: data.info.id, name: data.info.name, price: data.info.price};
      }
    );
    
    this.connectCodeBlockEvent(this.entity,
      hz.CodeBlockEvents.OnPlayerEnterTrigger,
      () => {
        if(!this.memeSaved) return;
        this.connect();
      }
    );

    this.connectCodeBlockEvent(this.entity,
      hz.CodeBlockEvents.OnPlayerExitTrigger,
      () => {this.disconnect();}
    );
  }
}
hz.Component.register(SellDisplayUpdated);