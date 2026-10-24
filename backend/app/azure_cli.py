"""Consistent --no-mock front door for existing Azure-capable learning runtimes."""

import argparse
import os
import sys


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("lab", choices=["tools", "evaluate", "experiments"])
    parser.add_argument("--no-mock", action="store_true",
                        help="Select Azure and authorize potentially paid calls for this run.")
    args, remaining = parser.parse_known_args()
    if args.no_mock and any(argument.split("=")[0] in {"--provider", "--mode"} for argument in remaining):
        parser.error("--no-mock cannot be combined with another provider/mode selector")
    previous_mode = os.environ.get("MODEL_MODE")
    previous_argv = sys.argv
    try:
        if args.no_mock:
            os.environ["MODEL_MODE"] = "azure"
        if args.lab == "tools":
            from .development_lab import main as run
            arguments = ["tools", *remaining]
            if args.no_mock:
                arguments += ["--provider", "azure", "--allow-provider"]
        elif args.lab == "evaluate":
            from .provider_evaluation import main as run
            arguments = remaining
            if args.no_mock:
                arguments += ["--provider", "azure", "--allow-provider"]
        else:
            from .experiments import main as experiment
            arguments = remaining
            if args.no_mock:
                arguments += ["--mode", "azure", "--allow-live"]
            return experiment(arguments)
        sys.argv = ["azure_cli-" + args.lab, *arguments]
        code = run()
        return 0 if code is None else code
    finally:
        sys.argv = previous_argv
        if args.no_mock:
            if previous_mode is None:
                os.environ.pop("MODEL_MODE", None)
            else:
                os.environ["MODEL_MODE"] = previous_mode


if __name__ == "__main__":
    raise SystemExit(main())
