import { VerifyOptions } from '../core/types';
import { BaseJwtOptions } from '../types/middleware';

/**
 * Picks the options for `verifyToken`. `algorithms` wins over the single `algorithm`.
 */
export const toVerifyOptions = ({
  secret,
  algorithm,
  algorithms = algorithm && [algorithm],
}: BaseJwtOptions): VerifyOptions => ({ secret, algorithms });
