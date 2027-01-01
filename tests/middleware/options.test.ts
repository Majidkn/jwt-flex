import { toVerifyOptions } from '../../src/middleware/options';

describe('toVerifyOptions', () => {
  const secret = 'test-secret';

  it('should leave algorithms unset by default', () => {
    expect(toVerifyOptions({ secret })).toEqual({ secret, algorithms: undefined });
  });

  it('should use algorithm as the only allowed algorithm', () => {
    expect(toVerifyOptions({ secret, algorithm: 'RS256' }).algorithms).toEqual(['RS256']);
  });

  it('should prefer algorithms over algorithm', () => {
    expect(
      toVerifyOptions({ secret, algorithm: 'HS256', algorithms: ['RS256'] }).algorithms,
    ).toEqual(['RS256']);
  });
});
