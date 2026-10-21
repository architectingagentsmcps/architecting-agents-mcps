import asyncio
import os

from temporalio.worker import Worker

from .core import initialize
from .integrations import IntelligenceWorkflow, execute_capstone, temporal_client


async def main():
    initialize()
    client = await temporal_client()
    async with Worker(client, task_queue=os.getenv("TEMPORAL_TASK_QUEUE", "intelligence-workbench"),
                      workflows=[IntelligenceWorkflow], activities=[execute_capstone]):
        await asyncio.Event().wait()


if __name__ == "__main__":
    asyncio.run(main())
