import * as hz from 'horizon/core';

export class BaseState extends hz.Component<typeof BaseState> {
  static propsDefinition = {};

  private entities_cache = new Map<string, hz.Entity>();

  getEntity(tag: string): hz.Entity|undefined {
    const cached = this.entities_cache.get(tag);
    if(cached) return cached;

    const entity = this.entity.children.get().find(value => value.tags.contains(tag));
    if(!entity) {
      console.warn(`No se ha encontrado la entidad con el tag "${tag}", desde ${this.entity.name.get()}`);
      return undefined;
    }

    this.entities_cache.set(tag, entity);

    return entity;
  }

  invalidateEntity(tag: string) {
    this.entities_cache.delete(tag);
  }

  clearCache() {
    this.entities_cache.clear();
  }

  start() {}
}

hz.Component.register(BaseState);