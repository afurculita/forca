const requiredObservers = {
  'US-04': ['runtime', 'agentGateway', 'browserLease'],
  'US-05': ['browse', 'assist', 'workbench'],
};

export function deriveBrowseVerdict(story, observations) {
  const required = requiredObservers[story];
  if (!required) {
    throw new RangeError(`Unsupported Browse story: ${story}`);
  }

  if (!isPlainRecord(observations)) {
    throw new TypeError('observations must be a plain record');
  }
  if (Object.values(observations).some((value) => typeof value !== 'boolean')) {
    throw new TypeError('observation values must be booleans');
  }

  const observedCount = required.filter(
    (observer) => Object.hasOwn(observations, observer) && observations[observer] === true,
  ).length;
  if (observedCount === required.length) return 'satisfied';
  if (observedCount === 0) return 'not-provable';
  return 'partial';
}

function isPlainRecord(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
