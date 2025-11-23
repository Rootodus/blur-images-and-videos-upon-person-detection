import onnx

# --- Configuration ---
MODEL_PATH = "chrome/onnxModel/human-detection.onnx"
# -------------------

def get_shape_from_tensor_info(tensor_info):
    """Extracts shape from a tensor's type information."""
    try:
        return [dim.dim_value for dim in tensor_info.type.tensor_type.shape.dim]
    except Exception:
        return "Unknown Shape"

try:
    # Load the ONNX model
    model = onnx.load(MODEL_PATH)
    print(f"Successfully loaded model from: {MODEL_PATH}\n")

    # Get the graph from the model
    graph = model.graph

    # --- Print Inputs ---
    print("--- Model Inputs ---")
    for input_tensor in graph.input:
        name = input_tensor.name
        shape = get_shape_from_tensor_info(input_tensor)
        print(f"  Name: {name}, Shape: {shape}")
    
    print("\n--- Model Outputs ---")
    # --- Print Outputs ---
    for output_tensor in graph.output:
        name = output_tensor.name
        shape = get_shape_from_tensor_info(output_tensor)
        print(f"  Name: {name}, Shape: {shape}")
    
    print("\n")

except FileNotFoundError:
    print(f"Error: Model file not found at '{MODEL_PATH}'")
except Exception as e:
    print(f"An error occurred: {e}")