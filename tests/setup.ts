import { setContent, levels } from '../src/content'
import { initPhysics } from '../src/physics'
import itemData from '../public/data/items.json'
import levelData from '../public/data/levels.json'
export async function setup() {
  setContent(itemData, levelData)
  await initPhysics()
}
