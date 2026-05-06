Print a "where am I?" map of the wizard. Read `.dwelly/state.yml` and produce:

```
Phase map:
  [✓] 1. Bootstrap
  [✓] 2. Configure
  [→] 3. Describe-task   ← you are here
  [ ] 4. Build
  [ ] 5. Verify
  [ ] 6. Deploy

Current task: <state.current_task.title or "(none)">
Deployed: <state.deploy.service_url or "(not yet)">
```

Then ask: "Want to continue, or do something else?"
