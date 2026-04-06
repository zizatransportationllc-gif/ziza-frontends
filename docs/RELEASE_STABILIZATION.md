# Release Stabilization

This package adds a stricter release process to reduce repeated frontend build failures.

## Rules
1. Backend compile must pass
2. Backend tests must pass
3. Each frontend must install/build independently
4. Each service Docker image must build independently
5. Only then create the delivery zip

## Command
bash scripts/release_check.sh
