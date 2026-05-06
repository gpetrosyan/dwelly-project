# Phase routing — examples

## bootstrap → configurator

state.yml shows `phase: bootstrap` and all `bootstrap.*` are `ok`. dwelly-wizard updates `phase: configure` and dispatches `dwelly-configurator`.

## describe-task → architect

state.yml shows `phase: describe-task` and `current_task.id` is empty. User says "I want a page that shows last 30 days of bookings". Dispatch `dwelly-architect` to build the plan.

## build → reviewer

state.yml shows `phase: build` with `current_task.build_complete: true`. dwelly-wizard updates `phase: verify` and dispatches `dwelly-reviewer`.

## reviewer fail → re-dispatch reviewer

state.yml shows `phase: verify` and `current_task.review_passed: false` after reviewer ran. The reviewer is the loop owner; on next user message, dispatch reviewer again with the user's response (e.g., "fix the lint errors").

## deploy → iterate

After successful deploy, dwelly-wizard archives `current_task` into `history`, resets `current_task`, sets `phase: describe-task`, and asks the user "what next?".
