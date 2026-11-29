// Titik masuk Worker. Hanya boleh mengekspor handler.
import { tangani, type Env } from './tangani'

export default {
  fetch: (permintaan: Request, env: Env) => tangani(permintaan, env),
}
