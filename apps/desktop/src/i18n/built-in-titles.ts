import { builtInBlueprints, legacyBuiltInBlueprints, builtInRecipes, type LibraryPath } from '@nodus/domain'
import { enumLabel, productLabel } from './i18n.js'

/** Localize only an unchanged title with matching built-in provenance. Stored/user text stays raw. */
export function nodeDisplayTitle(data: { readonly title: string; readonly nodeType?: string; readonly configuration?: Readonly<Record<string, unknown>> }): string {
  const config=data.configuration
  if (data.nodeType && data.title.toUpperCase()===data.nodeType && !(config && typeof config['pathId']==='string')) return enumLabel(data.nodeType)
  if (!config || typeof config['pathId'] !== 'string') return data.title
  const recipe=builtInRecipes.find(item=>item.id===config['recipeId'] && item.version===config['recipeVersion'] && item.primitive===data.nodeType)
  const blueprint=[...builtInBlueprints, ...legacyBuiltInBlueprints].find(item=>item.id===config['originBlueprintId'] && item.version===config['originBlueprintVersion'])
  const step=blueprint?.nodes.find(item=>item.key===config['blueprintNodeKey'] && item.recipeId===recipe?.id && item.recipeVersion===recipe?.version)
  if (step && data.title===step.title) return productLabel(step.title)
  return recipe && data.title===recipe.name ? productLabel(recipe.name) : data.title
}
type PathIdentity=Pick<LibraryPath,'originBlueprintId'|'originBlueprintVersion'|'name'>
function origin(path: PathIdentity){return [...builtInBlueprints, ...legacyBuiltInBlueprints].find(item=>item.id===path.originBlueprintId && item.version===path.originBlueprintVersion)}
export function pathDisplayTitle(path: PathIdentity): string {
  const blueprint=origin(path)
  return blueprint && path.name===blueprint.name ? productLabel(blueprint.name) : path.name
}
export function pathSectionDisplayTitle(path: PathIdentity, name: string): string {
  return origin(path)?.nodes.some(node=>node.section===name) ? productLabel(name) : name
}
