// The installed 1.20.1 Node backend re-exports its matching common API.
declare module 'onnxruntime-node' {
  export {InferenceSession, Tensor} from 'onnxruntime-common';
}
