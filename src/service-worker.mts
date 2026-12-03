import { REXConfiguration, REXMessage, REXMessageResponse } from '@bric/rex-core/types'
import rexCorePlugin, { REXServiceWorkerModule, registerREXModule } from '@bric/rex-core/service-worker'
import { REXContentProcessorManager } from '@bric/rex-content-processing/library'

export interface REXProcessContentMessage extends REXMessage {
  messageType: 'processContent',
  content: any // eslint-disable-line @typescript-eslint/no-explicit-any
}

export interface REXProcessContentMessageResponse extends REXMessageResponse {
  messageType: 'processContent',
  content: any // eslint-disable-line @typescript-eslint/no-explicit-any
}

/*
 * This class primarily exists to sync remote configuration between the remote endpoint and the actual content processors.
 */
class REXContentProcessingModule extends REXServiceWorkerModule {
  constructor() {
    super()
  }

  moduleName() {
    return 'ContentProcessingModule'
  }

  setup() {
    this.refreshConfiguration()
  }

  refreshConfiguration() {
    rexCorePlugin.fetchConfiguration()
      .then((configuration:REXConfiguration) => {
        if (configuration !== undefined) {
          const contentConfig = configuration['content_processing']

          if (contentConfig !== undefined) {
            this.updateConfiguration(contentConfig)

            return
          }
        }

        setTimeout(() => {
          this.refreshConfiguration()
        }, 1000)
      })
  }

  updateConfiguration(config:any) { // eslint-disable-line @typescript-eslint/no-explicit-any
    REXContentProcessorManager.getInstance().updateConfiguration(config)
  }

  handleMessage(message:REXMessage, sender:chrome.runtime.MessageSender|null, sendResponse:(response:REXMessageResponse) => void):boolean {
    if (message.messageType == 'processContent') {
      const processMessage = message as REXProcessContentMessage

      REXContentProcessorManager.getInstance().processContent(processMessage.content)
        .then((content) => {
          sendResponse({
            messageType: 'processContent',
            handler: 'rex-content-processing',
            outcome: 'success',
            content
          } as REXProcessContentMessageResponse)
        })
        .catch((err) => {
          console.log(`[rex-content-processing] handleMessage error: ${err}`)

          sendResponse({
            messageType: 'processContent',
            handler: 'rex-content-processing',
            outcome: 'error',
            error: { message: `${err}` }
          })
        })

      return true
    }

    return false
  }
}

const plugin = new REXContentProcessingModule()

registerREXModule(plugin)

export default plugin
