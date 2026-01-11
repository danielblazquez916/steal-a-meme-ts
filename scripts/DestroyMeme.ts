import * as hz from 'horizon/core';

// I always thought this class should be deleted, but fuck it
class DestroyMeme extends hz.Component<typeof DestroyMeme> {
  static propsDefinition = {};

  destroy = () => {
    this.connectCodeBlockEvent(
      this.entity,
      hz.CodeBlockEvents.OnEntityEnterTrigger,
      (entity) => {
        this.world.deleteAsset(entity, true);
      }
    );
  }

  start() {
    this.destroy();
  }
}
hz.Component.register(DestroyMeme);