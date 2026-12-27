// Forca fork: runtime method for the command cards' live output. It reads on the chat's host,
// where the command runs and writes its output file.
import { defineMethod, notShared } from '../../core'
import { FleetCommandOutputTailParams } from '../../../../../shared/rpc-contract/fleet/fleet-command-output-params'
import { readCommandOutputTail } from '../../../../fleet/command-output/command-output-tail'

export const FLEET_COMMAND_OUTPUT_METHODS = [
  defineMethod({
    name: 'fleetCommandOutput.tail',
    callers: { phone: 'refused', teammate: 'refused' },
    ...notShared('workspace'),
    params: FleetCommandOutputTailParams,
    handler: async (request) => readCommandOutputTail(request)
  })
]
