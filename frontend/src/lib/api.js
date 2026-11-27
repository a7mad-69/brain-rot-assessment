import { loadForest, assess } from './browser-model.js'
export class ApiError extends Error {}
export const getModelInfo = async () => (await loadForest()).info
export const predict = async payload => {try{return assess(await loadForest(),payload)}catch(e){throw new ApiError(e.message)}}
