# Smart Home Security and Emergency Alert System
## Relay Home 1.2 | Examiner walkthrough

Open **Relay Home Mobile.exe** in the extracted deliverables folder. Show the resident dashboard to the audience. Keep the examiner controls, camera preview, pairing codes and PIN private.

### Ask the examiner to make a prediction

Open **3D home** and select **Explore in 3D**. Rotate the furnished apartment and locate the kitchen. Return to live view. Choose **Smoke** and **Start demo**. At observation 8, the smoke index has reached 45. Ask the examiner which next reading will raise a warning. Try 44, then **Try another choice** and 45. Two consecutive readings of 45 or more trigger the kitchen warning. Check that both windows show the same incident. Return to routine.

For an alternative trial, choose **Entry** to test whether the item returns after a door event, or **Power** to distinguish an outage from a simulated fault. **All trials** opens 19 preset scenarios. These use simulated sensors and contacts.

### Demonstrate a live watch

With permission, aim a stationary laptop camera at a patterned book. Open **Theft watch**, enable the camera, select **Valuable**, frame the book tightly and set a temporary six-digit PIN. Arm with the scene steady. Ask the examiner to remove the book and leave the area clear for several seconds. Check the resident alert and timestamped log. Stop the camera while armed to show a separate interruption. Disarm using the PIN.

For a doorway, choose **Entrance** before arming. It looks for sustained movement instead of comparing a valuable against its original appearance. A changed scene can have innocent causes. The system cannot identify a thief or dispatch responders.

### What changed on Android

Install **RelayHome-1.2-mobile.apk**. **Phone camera** works independently with either lens. To receive laptop alerts or use the phone as a linked sensor, follow the USB instructions in [START-HERE.txt](../../START-HERE.txt). For a linked sensor the laptop shows events while the preview stays on the phone. Leave the camera app in the foreground.

### What was measured

The built-in Acer camera registered an item change and a feed interruption in one supervised trial. The Android 15 emulator received separate system notifications from a generated stream. Its simulated rear and front lenses passed standalone and linked checks. See [field notes](field.md) and the [Android notification](resident-alert.png). Physical Android and speaker validation remain open. The original academic results cover the simulation study only.
