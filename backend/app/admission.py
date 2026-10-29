"""Bounded single-process start-rate admission, not a distributed quota service."""

import math
from threading import Lock
from time import monotonic


class AdmissionUnavailable(RuntimeError):
    pass


class TokenBucket:
    def __init__(self, capacity=10, refill_per_second=1.0, max_keys=1024, clock=monotonic):
        if (type(capacity) is not int or capacity < 1
                or type(max_keys) is not int or max_keys < 1
                or type(refill_per_second) not in (int, float)
                or not math.isfinite(refill_per_second) or refill_per_second <= 0):
            raise ValueError("INVALID_ADMISSION_CONFIGURATION")
        self.capacity, self.refill = capacity, refill_per_second
        self.max_keys, self.clock = max_keys, clock
        self.buckets, self.lock = {}, Lock()

    def admit(self, key):
        if not isinstance(key, str) or not key or len(key) > 200:
            raise ValueError("INVALID_ADMISSION_KEY")
        with self.lock:
            now = self.clock()
            if key not in self.buckets and len(self.buckets) >= self.max_keys:
                expired = [name for name, (tokens, updated) in self.buckets.items()
                           if tokens + max(0, now - updated) * self.refill >= self.capacity]
                for name in expired:
                    del self.buckets[name]
                if len(self.buckets) >= self.max_keys:
                    raise AdmissionUnavailable("ADMISSION_KEY_CAPACITY")
            tokens, updated = self.buckets.get(key, (self.capacity, now))
            tokens = min(self.capacity, tokens + max(0, now - updated) * self.refill)
            if tokens < 1:
                self.buckets[key] = (tokens, now)
                return max(1, math.ceil((1 - tokens) / self.refill))
            self.buckets[key] = (tokens - 1, now)
            return None


request_limiter = TokenBucket()
